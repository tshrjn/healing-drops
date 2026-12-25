CREATE TABLE "page_aliases" (
	"kind" text NOT NULL,
	"id" text NOT NULL,
	"target_id" text NOT NULL,
	CONSTRAINT "page_aliases_kind_id_pk" PRIMARY KEY("kind","id")
);
--> statement-breakpoint
ALTER TABLE "papers" ADD COLUMN "listed" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX "page_aliases_target_idx" ON "page_aliases" USING btree ("kind","target_id");