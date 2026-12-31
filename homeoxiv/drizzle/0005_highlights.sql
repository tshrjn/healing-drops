CREATE TABLE "highlights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"paper_id" text NOT NULL,
	"anchor" text,
	"quote" text,
	"page" smallint,
	"nth" smallint DEFAULT 0 NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"edited_at" timestamp with time zone,
	CONSTRAINT "highlights_len" CHECK (length("highlights"."note") <= 5000 and length(coalesce("highlights"."quote", '')) <= 3000),
	CONSTRAINT "highlights_holds" CHECK ("highlights"."quote" is not null or "highlights"."note" <> '')
);
--> statement-breakpoint
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_paper_id_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."papers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "highlights_user_idx" ON "highlights" USING btree ("user_id","paper_id","created_at");--> statement-breakpoint
CREATE INDEX "highlights_paper_idx" ON "highlights" USING btree ("paper_id");