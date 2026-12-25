CREATE TABLE "action_usage" (
	"user_id" text NOT NULL,
	"action" text NOT NULL,
	"day" date NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "action_usage_user_id_action_day_pk" PRIMARY KEY("user_id","action","day")
);
--> statement-breakpoint
CREATE TABLE "catalogue_loads" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "catalogue_loads_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "authors" ADD COLUMN "recent_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "authors" ADD COLUMN "topics" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "papers" ADD COLUMN "card" jsonb;--> statement-breakpoint
ALTER TABLE "papers" ADD COLUMN "ids" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "papers" ADD COLUMN "is_retracted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "action_usage" ADD CONSTRAINT "action_usage_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;