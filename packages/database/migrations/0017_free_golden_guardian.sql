CREATE TABLE "feature_flags" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"percent" integer DEFAULT 0 NOT NULL,
	"created_by" text,
	"published_at" timestamp (6) with time zone,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feature_flags_percent_check" CHECK ("feature_flags"."percent" BETWEEN 0 AND 100)
);
