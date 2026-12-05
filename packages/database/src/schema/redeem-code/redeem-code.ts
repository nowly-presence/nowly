import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const redeemCode = pgTable(
  "redeem_codes",
  {
    id: text("id").primaryKey(),
    codeHash: text("code_hash").notNull(),
    hint: text("hint").notNull(),
    fingerprint: text("fingerprint"),
    label: text("label").default("").notNull(),
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").default(0).notNull(),
    startsAt: timestamp("starts_at", {
      withTimezone: true,
      precision: 6
    }),
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      precision: 6
    }),
    disabledAt: timestamp("disabled_at", {
      withTimezone: true,
      precision: 6
    }),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      precision: 6
    })
      .defaultNow()
      .notNull()
  },
  (table) => [
    uniqueIndex("redeem_codes_code_hash_key").on(table.codeHash),
    index("redeem_codes_created_at_idx").on(table.createdAt),
    check("redeem_codes_max_uses_check", sql`${table.maxUses} IS NULL OR ${table.maxUses} > 0`)
  ]
);