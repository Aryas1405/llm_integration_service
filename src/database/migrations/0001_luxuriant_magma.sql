ALTER TABLE "auth_sessions" RENAME COLUMN "ip_address" TO "last_used_at";--> statement-breakpoint
ALTER TABLE "auth_sessions" ALTER COLUMN "refresh_token_hash" SET DATA TYPE varchar(64);--> statement-breakpoint
ALTER TABLE "auth_sessions" ALTER COLUMN "refresh_token_hash" DROP NOT NULL;--> statement-breakpoint
CREATE INDEX "auth_sessions_user_id_idx" ON "auth_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "auth_sessions_expires_at_idx" ON "auth_sessions" USING btree ("expires_at");--> statement-breakpoint
ALTER TABLE "auth_sessions" DROP COLUMN "user_agent";