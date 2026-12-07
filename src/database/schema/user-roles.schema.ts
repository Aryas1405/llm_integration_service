import {
  pgTable,
  uuid,
  timestamp,
  primaryKey,
  index,
} from 'drizzle-orm/pg-core';

import { users } from './users.schema';
import { roles } from './roles.schema';

export const userRoles = pgTable(
  'user_roles',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {
        onDelete: 'cascade',
      }),

    roleId: uuid('role_id')
      .notNull()
      .references(() => roles.id, {
        onDelete: 'cascade',
      }),

    assignedAt: timestamp('assigned_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      name: 'user_roles_pk',
      columns: [table.userId, table.roleId],
    }),

    index('user_roles_role_id_idx')
      .on(table.roleId),
  ],
);