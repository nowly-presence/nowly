import { sql } from "drizzle-orm";
import { check, foreignKey, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { presence } from "@nowly/database/schema/presence/presence";

export const presenceAnnouncement = pgTable(
  "presence_announcements",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    version: text("version").notNull(),
    kind: text("kind").notNull(),
    payload: jsonb("payload").notNull(),
    scheduledFor: timestamp("scheduled_for", {
      withTimezone: true,
      precision: 6
    }).notNull(),
    status: text("status").default("scheduled").notNull(),
    attempts: integer("attempts").default(0).notNull(),
    lockedUntil: timestamp("locked_until", {
      withTimezone: true,
      precision: 6
    }),
    lastError: text("last_error"),
    sentAt: timestamp("sent_at", {
      withTimezone: true,
      precision: 6
    }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      precision: 6
    })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      precision: 6
    })
      .defaultNow()
      .notNull()
  },
  (table) => [
    uniqueIndex("presence_announcements_scheduled_for_key")
      .on(table.scheduledFor)
      .where(sql`${table.status} = 'scheduled'`),
    index("presence_announcements_slug_idx").on(table.slug),
    index("presence_announcements_status_scheduled_for_idx").on(table.status, table.scheduledFor),
    foreignKey({
      name: "presence_announcements_slug_fkey",
      columns: [table.slug],
      foreignColumns: [presence.slug]
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    check("presence_announcements_kind_check", sql`${table.kind} IN ('published', 'updated')`),
    check("presence_announcements_status_check", sql`${table.status} IN ('scheduled', 'sent')`)
  ]
);