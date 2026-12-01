ALTER TABLE "creator_presences" ADD COLUMN "published_commit" text;--> statement-breakpoint
UPDATE "creator_presences" AS "published" SET "published_commit" = COALESCE(
	(SELECT "event"."details"->>'commit' FROM "presence_submission_events" AS "event" WHERE "event"."submission_id" = "published"."submission_id" AND "event"."type" = 'pr.opened' ORDER BY "event"."created_at" DESC LIMIT 1),
	(SELECT "event"."details"->>'commit' FROM "presence_submission_events" AS "event" WHERE "event"."submission_id" = "published"."submission_id" AND "event"."type" = 'published' ORDER BY "event"."created_at" DESC LIMIT 1)
);