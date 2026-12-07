
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { inArray } from 'drizzle-orm';

import * as schema from '../schema';
import {
  roles,
  permissions,
  rolePermissions,
} from '../schema';

const permissionDefinitions = [
  {
    key: 'users:read',
    resource: 'users',
    action: 'read',
    description: 'View users',
  },
  {
    key: 'users:create',
    resource: 'users',
    action: 'create',
    description: 'Create users',
  },
  {
    key: 'users:update',
    resource: 'users',
    action: 'update',
    description: 'Update users',
  },
  {
    key: 'users:delete',
    resource: 'users',
    action: 'delete',
    description: 'Delete users',
  },
  {
    key: 'projects:read',
    resource: 'projects',
    action: 'read',
    description: 'View projects',
  },
  {
    key: 'projects:create',
    resource: 'projects',
    action: 'create',
    description: 'Create projects',
  },
  {
    key: 'projects:update',
    resource: 'projects',
    action: 'update',
    description: 'Update projects',
  },
  {
    key: 'projects:delete',
    resource: 'projects',
    action: 'delete',
    description: 'Delete projects',
  },
  {
    key: 'roles:read',
    resource: 'roles',
    action: 'read',
    description: 'View roles',
  },
  {
    key: 'roles:create',
    resource: 'roles',
    action: 'create',
    description: 'Create roles',
  },
  {
    key: 'roles:update',
    resource: 'roles',
    action: 'update',
    description: 'Update roles',
  },
  {
    key: 'roles:delete',
    resource: 'roles',
    action: 'delete',
    description: 'Delete roles',
  },
  {
    key: 'permissions:read',
    resource: 'permissions',
    action: 'read',
    description: 'View permissions',
  },
  {
    key: 'profile:read',
    resource: 'profile',
    action: 'read',
    description: 'View own profile',
  },
  {
    key: 'profile:update',
    resource: 'profile',
    action: 'update',
    description: 'Update own profile',
  },
] as const;

const roleDefinitions = [
  {
    name: 'admin',
    description: 'Full administrative access',
    isSystem: true,
  },
  {
    name: 'manager',
    description: 'Manage users and projects',
    isSystem: true,
  },
  {
    name: 'user',
    description: 'Standard application user',
    isSystem: true,
  },
] as const;

const rolePermissionMap: Record<string, string[]> = {
  admin: permissionDefinitions.map((permission) => permission.key),

  manager: [
    'users:read',
    'projects:read',
    'projects:create',
    'projects:update',
    'profile:read',
    'profile:update',
  ],

  user: [
    'projects:read',
    'profile:read',
    'profile:update',
  ],
};

async function main() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is missing');
  }

  const pool = new Pool({
    connectionString,
    application_name: 'llm-integration-service-rbac-seed',
  });

  try {
    const db = drizzle(pool, { schema });

    await db.transaction(async (tx) => {
      // 1. Insert roles without overwriting existing roles.
      await tx
        .insert(roles)
        .values([...roleDefinitions])
        .onConflictDoNothing({
          target: roles.name,
        });

      // 2. Insert permissions without overwriting existing permissions.
      await tx
        .insert(permissions)
        .values([...permissionDefinitions])
        .onConflictDoNothing({
          target: permissions.key,
        });

      // 3. Fetch role and permission IDs.
      const roleRows = await tx
        .select({
          id: roles.id,
          name: roles.name,
        })
        .from(roles)
        .where(
          inArray(
            roles.name,
            roleDefinitions.map((role) => role.name),
          ),
        );

      const permissionRows = await tx
        .select({
          id: permissions.id,
          key: permissions.key,
        })
        .from(permissions)
        .where(
          inArray(
            permissions.key,
            permissionDefinitions.map((permission) => permission.key),
          ),
        );

      const roleIdMap = new Map(
        roleRows.map((role) => [role.name, role.id]),
      );

      const permissionIdMap = new Map(
        permissionRows.map((permission) => [
          permission.key,
          permission.id,
        ]),
      );

      // 4. Create role-permission mappings.
      const mappings = Object.entries(rolePermissionMap).flatMap(
        ([roleName, permissionKeys]) => {
          const roleId = roleIdMap.get(roleName);

          if (!roleId) {
            throw new Error(`Role not found: ${roleName}`);
          }

          return permissionKeys.map((permissionKey) => {
            const permissionId = permissionIdMap.get(permissionKey);

            if (!permissionId) {
              throw new Error(
                `Permission not found: ${permissionKey}`,
              );
            }

            return {
              roleId,
              permissionId,
            };
          });
        },
      );

      await tx
        .insert(rolePermissions)
        .values(mappings)
        .onConflictDoNothing();
    });

    console.log('RBAC seed completed successfully.');
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error('RBAC seed failed:', error);
  process.exitCode = 1;
});
