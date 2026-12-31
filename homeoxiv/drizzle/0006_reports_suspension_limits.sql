CREATE TABLE "sign_in_limits" (
	"key" text NOT NULL,
	"action" text NOT NULL,
	"since" timestamp with time zone DEFAULT now() NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "sign_in_limits_key_action_pk" PRIMARY KEY("key","action")
);
--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "body" text;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "quote" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "suspended_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "sign_in_limits_since_idx" ON "sign_in_limits" USING btree ("since");--> statement-breakpoint
CREATE INDEX "comment_votes_comment_idx" ON "comment_votes" USING btree ("comment_id");--> statement-breakpoint
CREATE INDEX "comments_parent_idx" ON "comments" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "notifications_comment_idx" ON "notifications" USING btree ("comment_id");--> statement-breakpoint
CREATE INDEX "reports_comment_idx" ON "reports" USING btree ("comment_id");--> statement-breakpoint
UPDATE "reports" r SET "body" = c."body", "quote" = c."quote" FROM "comments" c WHERE c."id" = r."comment_id" AND c."deleted_at" IS NULL;
