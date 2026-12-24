CREATE TABLE "presence_announcements" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"version" text NOT NULL,
	"kind" text NOT NULL,
	"payload" jsonb NOT NULL,
	"scheduled_for" timestamp (6) with time zone NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp (6) with time zone,
	"last_error" text,
	"sent_at" timestamp (6) with time zone,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "presence_announcements_kind_check" CHECK ("presence_announcements"."kind" IN ('published', 'updated')),
	CONSTRAINT "presence_announcements_status_check" CHECK ("presence_announcements"."status" IN ('scheduled', 'sent'))
);
--> statement-breakpoint
ALTER TABLE "presence_announcements" ADD CONSTRAINT "presence_announcements_slug_fkey" FOREIGN KEY ("slug") REFERENCES "public"."presences"("slug") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "presence_announcements_scheduled_for_key" ON "presence_announcements" USING btree ("scheduled_for") WHERE "presence_announcements"."status" = 'scheduled';--> statement-breakpoint
CREATE INDEX "presence_announcements_slug_idx" ON "presence_announcements" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "presence_announcements_status_scheduled_for_idx" ON "presence_announcements" USING btree ("status","scheduled_for");