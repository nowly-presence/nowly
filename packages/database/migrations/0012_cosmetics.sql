CREATE TABLE "cosmetic_claims" (
	"id" text PRIMARY KEY NOT NULL,
	"offer_key" text NOT NULL,
	"item_id" text NOT NULL,
	"user_id" text,
	"day" text NOT NULL,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cosmetic_items" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"type" text NOT NULL,
	"slot" text,
	"name" jsonb NOT NULL,
	"description" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"legendary" boolean DEFAULT false NOT NULL,
	"version" integer NOT NULL,
	"manifest" jsonb NOT NULL,
	"storage_key" text NOT NULL,
	"package_url" text NOT NULL,
	"sha256" text NOT NULL,
	"size" integer NOT NULL,
	"signature" text NOT NULL,
	"signed_at" text NOT NULL,
	"has_preview" boolean DEFAULT false NOT NULL,
	"retired_at" timestamp (6) with time zone,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cosmetic_items_type_check" CHECK ("cosmetic_items"."type" IN ('cosmetic', 'calendar-style', 'decor'))
);
--> statement-breakpoint
CREATE TABLE "cosmetic_offers" (
	"key" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"item_id" text,
	"opens_on" text NOT NULL,
	"closes_on" text,
	"time_zone" text DEFAULT 'local' NOT NULL,
	"conditions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"title" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cosmetic_offers_kind_check" CHECK ("cosmetic_offers"."kind" IN ('button', 'gift', 'decor')),
	CONSTRAINT "cosmetic_offers_status_check" CHECK ("cosmetic_offers"."status" IN ('draft', 'published', 'closed'))
);
--> statement-breakpoint
ALTER TABLE "cosmetic_claims" ADD CONSTRAINT "cosmetic_claims_offer_key_fkey" FOREIGN KEY ("offer_key") REFERENCES "public"."cosmetic_offers"("key") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cosmetic_claims" ADD CONSTRAINT "cosmetic_claims_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."cosmetic_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cosmetic_claims" ADD CONSTRAINT "cosmetic_claims_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cosmetic_offers" ADD CONSTRAINT "cosmetic_offers_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."cosmetic_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "cosmetic_claims_user_id_offer_key_key" ON "cosmetic_claims" USING btree ("user_id","offer_key");--> statement-breakpoint
CREATE INDEX "cosmetic_claims_offer_key_idx" ON "cosmetic_claims" USING btree ("offer_key");--> statement-breakpoint
CREATE UNIQUE INDEX "cosmetic_items_slug_key" ON "cosmetic_items" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "cosmetic_offers_status_idx" ON "cosmetic_offers" USING btree ("status");