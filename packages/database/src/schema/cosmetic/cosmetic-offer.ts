import { sql } from "drizzle-orm";
import { check, foreignKey, index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { cosmeticItem } from "@nowly/database/schema/cosmetic/cosmetic-item";

export const cosmeticOffer = pgTable(
  "cosmetic_offers",
  {
    key: text("key").primaryKey(),
    kind: text("kind").notNull(),
    status: text("status").default("draft").notNull(),
    itemId: text("item_id"),
    opensOn: text("opens_on").notNull(),
    closesOn: text("closes_on"),
    timeZone: text("time_zone").default("local").notNull(),
    conditions: jsonb("conditions")
      .default(sql`'[]'::jsonb`)
      .notNull(),
    title: jsonb("title")
      .default(sql`'{}'::jsonb`)
      .notNull(),
    note: text("note").default("").notNull(),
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
  (table) => [
    index("cosmetic_offers_status_idx").on(table.status),
    check("cosmetic_offers_kind_check", sql`${table.kind} IN ('button', 'gift', 'decor')`),
    check("cosmetic_offers_status_check", sql`${table.status} IN ('draft', 'published', 'closed')`),
    foreignKey({
      name: "cosmetic_offers_item_id_fkey",
      columns: [table.itemId],
      foreignColumns: [cosmeticItem.id]
    })
      .onUpdate("cascade")
      .onDelete("restrict")
  ]
);