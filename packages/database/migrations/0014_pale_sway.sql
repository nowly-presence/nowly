CREATE TABLE "extension_blocks" (
	"id" text PRIMARY KEY NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"versions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"below" text,
	"store" text,
	"message" jsonb NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_by" text,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "extension_blocks_status_check" CHECK ("extension_blocks"."status" IN ('active', 'lifted')),
	CONSTRAINT "extension_blocks_store_check" CHECK ("extension_blocks"."store" IS NULL OR "extension_blocks"."store" IN ('chrome', 'firefox'))
);
