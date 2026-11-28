ALTER TABLE "Announcement" ADD COLUMN "translationState" text;--> statement-breakpoint
ALTER TABLE "Announcement" ADD COLUMN "translationLockedUntil" timestamp (3);--> statement-breakpoint
ALTER TABLE "Announcement" ADD COLUMN "translationError" text;--> statement-breakpoint
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_translationState_check" CHECK ("Announcement"."translationState" IN ('hold', 'live'));