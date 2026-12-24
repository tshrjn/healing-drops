CREATE TABLE "author_aliases" (
	"id" text PRIMARY KEY NOT NULL,
	"author_id" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "hidden_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "author_aliases_author_idx" ON "author_aliases" USING btree ("author_id");