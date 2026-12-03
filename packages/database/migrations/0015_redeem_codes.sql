CREATE TABLE "redeem_codes" (
	"id" text PRIMARY KEY NOT NULL,
	"code_hash" text NOT NULL,
	"hint" text NOT NULL,
	"label" text DEFAULT '' NOT NULL,
	"max_uses" integer,
	"used_count" integer DEFAULT 0 NOT NULL,
	"starts_at" timestamp (6) with time zone,
	"expires_at" timestamp (6) with time zone,
	"disabled_at" timestamp (6) with time zone,
	"created_by" text,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "redeem_codes_max_uses_check" CHECK ("redeem_codes"."max_uses" IS NULL OR "redeem_codes"."max_uses" > 0)
);
--> statement-breakpoint
CREATE TABLE "redeem_code_items" (
	"code_id" text NOT NULL,
	"item_id" text NOT NULL,
	CONSTRAINT "redeem_code_items_pkey" PRIMARY KEY("code_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "redeem_code_uses" (
	"code_id" text NOT NULL,
	"user_id" text NOT NULL,
	"used_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "redeem_code_uses_pkey" PRIMARY KEY("code_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "redeem_code_items" ADD CONSTRAINT "redeem_code_items_code_id_fkey" FOREIGN KEY ("code_id") REFERENCES "public"."redeem_codes"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "redeem_code_items" ADD CONSTRAINT "redeem_code_items_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "public"."cosmetic_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "redeem_code_uses" ADD CONSTRAINT "redeem_code_uses_code_id_fkey" FOREIGN KEY ("code_id") REFERENCES "public"."redeem_codes"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "redeem_code_uses" ADD CONSTRAINT "redeem_code_uses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "redeem_codes_code_hash_key" ON "redeem_codes" USING btree ("code_hash");--> statement-breakpoint
CREATE INDEX "redeem_codes_created_at_idx" ON "redeem_codes" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "redeem_code_items_item_id_idx" ON "redeem_code_items" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "redeem_code_uses_user_id_idx" ON "redeem_code_uses" USING btree ("user_id");