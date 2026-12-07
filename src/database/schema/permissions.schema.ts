import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const permissions = pgTable(
  'permissions',
  {
    id: uuid('id')
      .defaultRandom()
      .primaryKey(),

    key: varchar('key', {
      length: 100,
    }).notNull(),

    resource: varchar('resource', {
      length: 50,
    }).notNull(),

    action: varchar('action', {
      length: 50,
    }).notNull(),

    description: varchar('description', {
      length: 255,
    }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    keyUniqueIndex: uniqueIndex('permissions_key_unique')
      .on(table.key),

    resourceActionUniqueIndex: uniqueIndex(
      'permissions_resource_action_unique',
    ).on(table.resource, table.action),
  }),
);