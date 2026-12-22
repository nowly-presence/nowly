import { foreignKey, index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { user } from "@nowly/database/schema/auth/user";

export const staffNotification = pgTable(
  "staff_notifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    kind: text("kind").notNull(),
    targetId: text("target_id").notNull(),
    subject: text("subject").notNull(),
    actorName: text("actor_name"),
    preview: text("preview"),
    details: jsonb("details")
      .default(sql`'{}'::jsonb`)
      .notNull(),
    readAt: timestamp("read_at", {
      withTimezone: true,
      precision: 6
    }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      precision: 6
    })
      .defaultNow()
      .notNull()
  },
  (table) => [
    index("staff_notifications_user_id_created_at_idx").on(table.userId, table.createdAt),
    index("staff_notifications_user_id_read_at_idx").on(table.userId, table.readAt),
    foreignKey({
      name: "staff_notifications_user_id_fkey",
      columns: [table.userId],
      foreignColumns: [user.id]
    })
      .onUpdate("cascade")
      .onDelete("cascade")
  ]
);