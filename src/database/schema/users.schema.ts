import { uuid, varchar, pgTable, pgEnum, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const userStatusEnum = pgEnum('user_status', [
    'active',
    'suspended',
    'pending_verification',
]);

export const users = pgTable(
    'users',
    {
        id: uuid('id')
            .defaultRandom()
            .primaryKey(),

        email: varchar('email', {
            length: 320
        }).notNull(),

        passwordHash: varchar('password_hash', {
            length: 255
        }).notNull(),

        status: userStatusEnum('status')
            .notNull()
            .default('pending_verification'),

        emailVerifiedAt: timestamp('email_verified_at', {
            withTimezone: true,
        }),

        createdAt: timestamp('created_at', {
            withTimezone: true,
        })
            .notNull()
            .defaultNow(),

        updatedAt: timestamp('updated_at', {
            withTimezone: true,
        })
            .notNull()
            .defaultNow(),
    },
    (table) => ({
        emailUniqueIndex: uniqueIndex('users_email_unique')
            .on(table.email),
    }),
);