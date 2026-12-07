-- Corrective migration: migration 0002 renamed "updated_at" to "is_system"
-- via RENAME COLUMN, which preserves the original data type
-- (timestamp with time zone) instead of changing it to boolean as declared
-- in the schema. This drops and recreates the column with the correct type.
ALTER TABLE "roles" DROP COLUMN "is_system";--> statement-breakpoint
ALTER TABLE "roles" ADD COLUMN "is_system" boolean DEFAULT false NOT NULL;
