ALTER TABLE "roles" RENAME COLUMN "updated_at" TO "is_system";--> statement-breakpoint
DROP INDEX "permissions_name_unique";--> statement-breakpoint
ALTER TABLE "user_roles" DROP CONSTRAINT "user_roles_user_id_role_id_pk";--> statement-breakpoint
ALTER TABLE "role_permissions" DROP CONSTRAINT "role_permissions_role_id_permission_id_pk";--> statement-breakpoint
ALTER TABLE "roles" ALTER COLUMN "name" SET DATA TYPE varchar(50);--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_pk" PRIMARY KEY("user_id","role_id");--> statement-breakpoint
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_pk" PRIMARY KEY("role_id","permission_id");--> statement-breakpoint
ALTER TABLE "permissions" ADD COLUMN "key" varchar(100) NOT NULL;--> statement-breakpoint
ALTER TABLE "permissions" ADD COLUMN "resource" varchar(50) NOT NULL;--> statement-breakpoint
ALTER TABLE "permissions" ADD COLUMN "action" varchar(50) NOT NULL;--> statement-breakpoint
ALTER TABLE "role_permissions" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "permissions_key_unique" ON "permissions" USING btree ("key");--> statement-breakpoint
CREATE UNIQUE INDEX "permissions_resource_action_unique" ON "permissions" USING btree ("resource","action");--> statement-breakpoint
CREATE INDEX "user_roles_role_id_idx" ON "user_roles" USING btree ("role_id");--> statement-breakpoint
CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions" USING btree ("permission_id");--> statement-breakpoint
ALTER TABLE "permissions" DROP COLUMN "name";--> statement-breakpoint
ALTER TABLE "permissions" DROP COLUMN "updated_at";--> statement-breakpoint
ALTER TABLE "role_permissions" DROP COLUMN "assigned_at";