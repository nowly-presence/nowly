import { foreignKey, index, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "@nowly/database/schema/auth/user";
import { cosmeticItem } from "@nowly/database/schema/cosmetic/cosmetic-item";
import { cosmeticOffer } from "@nowly/database/schema/cosmetic/cosmetic-offer";

export const cosmeticClaim = pgTable(
  "cosmetic_claims",
  {
    id: text("id").primaryKey(),
    offerKey: text("offer_key").notNull(),
    itemId: text("item_id").notNull(),
    userId: text("user_id"),
    day: text("day").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      precision: 6
    })
      .defaultNow()
      .notNull()
  },
  (table) => [
    uniqueIndex("cosmetic_claims_user_id_offer_key_key").on(table.userId, table.offerKey),
    index("cosmetic_claims_offer_key_idx").on(table.offerKey),
    foreignKey({
      name: "cosmetic_claims_offer_key_fkey",
      columns: [table.offerKey],
      foreignColumns: [cosmeticOffer.key]
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      name: "cosmetic_claims_item_id_fkey",
      columns: [table.itemId],
      foreignColumns: [cosmeticItem.id]
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      name: "cosmetic_claims_user_id_fkey",
      columns: [table.userId],
      foreignColumns: [user.id]
    })
      .onUpdate("cascade")
      .onDelete("cascade")
  ]
);