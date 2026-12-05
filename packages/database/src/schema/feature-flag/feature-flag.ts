import { sql } from "drizzle-orm";
import { check, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const featureFlag = pgTable(
  "feature_flags",
  {
    id: text("id").primaryKey(),
    label: text("label").notNull(),
    note: text("note").default("").notNull(),
    percent: integer("percent").default(0).notNull(),
    createdBy: text("created_by"),
    publishedAt: timestamp("published_at", {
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
      .$onUpdate(() => new Date())
  },
  (table) => [check("feature_flags_percent_check", sql`${table.percent} BETWEEN 0 AND 100`)]
);