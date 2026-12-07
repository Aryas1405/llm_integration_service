import {
  pgTable,
  uuid,
  varchar,
  boolean,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const roles = pgTable(
  'roles',
  {
    id: uuid('id')
      .defaultRandom()
      .primaryKey(),

    name: varchar('name', {
      length: 50,
    }).notNull(),

    description: varchar('description', {
      length: 255,
    }),

    isSystem: boolean('is_system')
      .notNull()
      .default(false),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    nameUniqueIndex: uniqueIndex('roles_name_unique')
      .on(table.name),
  }),
);