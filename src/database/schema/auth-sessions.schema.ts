import {
  pgTable,
  uuid,
  timestamp,
  varchar,
  index,
} from 'drizzle-orm/pg-core';

import { users } from './users.schema';

export const authSessions = pgTable(
  'auth_sessions',
  {
    id: uuid('id')
      .defaultRandom()
      .primaryKey(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {
        onDelete: 'cascade',
      }),

    refreshTokenHash: varchar('refresh_token_hash', {
      length: 64,
    }),

    expiresAt: timestamp('expires_at', {
      withTimezone: true,
    }).notNull(),

    revokedAt: timestamp('revoked_at', {
      withTimezone: true,
    }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    lastUsedAt: timestamp('last_used_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    userIdIdx: index('auth_sessions_user_id_idx')
      .on(table.userId),

    expiresAtIdx: index('auth_sessions_expires_at_idx')
      .on(table.expiresAt),
  }),
);