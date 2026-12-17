import { sql } from "drizzle-orm";
import { boolean, check, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export type CosmeticLegacyPackage = {
  storageKey: string;
  sha256: string;
  size: number;
  signature: string;
};

export const cosmeticItem = pgTable(
  "cosmetic_items",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    type: text("type").notNull(),
    slot: text("slot"),
    name: jsonb("name").notNull(),
    description: jsonb("description")
      .default(sql`'{}'::jsonb`)
      .notNull(),
    legendary: boolean("legendary").default(false).notNull(),
    rarity: text("rarity").default("common").notNull(),
    version: integer("version").notNull(),
    manifest: jsonb("manifest").notNull(),
    storageKey: text("storage_key").notNull(),
    packageUrl: text("package_url").notNull(),
    sha256: text("sha256").notNull(),
    size: integer("size").notNull(),
    signature: text("signature").notNull(),
    signedAt: text("signed_at").notNull(),
    legacy: jsonb("legacy").$type<CosmeticLegacyPackage | null>(),
    hasPreview: boolean("has_preview").default(false).notNull(),
    retiredAt: timestamp("retired_at", {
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
  (table) => [
    uniqueIndex("cosmetic_items_slug_key").on(table.slug),
    check("cosmetic_items_type_check", sql`${table.type} IN ('cosmetic', 'calendar-style', 'decor')`),
    check(
      "cosmetic_items_rarity_check",
      sql`${table.rarity} IN ('common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'exalted', 'exotic', 'transcendent', 'unique', 'exclusive')`
    )
  ]
);