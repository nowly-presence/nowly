import { sql } from "drizzle-orm";
import { check, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const extensionBlock = pgTable(
  "extension_blocks",
  {
    id: text("id").primaryKey(),
    status: text("status").default("active").notNull(),
    versions: jsonb("versions")
      .default(sql`'[]'::jsonb`)
      .notNull(),
    below: text("below"),
    store: text("store"),
    message: jsonb("message").notNull(),
    note: text("note").default("").notNull(),
    createdBy: text("created_by"),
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
    check("extension_blocks_status_check", sql`${table.status} IN ('active', 'lifted')`),
    check("extension_blocks_store_check", sql`${table.store} IS NULL OR ${table.store} IN ('chrome', 'firefox')`)
  ]
);