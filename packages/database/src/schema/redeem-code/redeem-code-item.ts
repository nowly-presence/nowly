import { foreignKey, index, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { cosmeticItem } from "@nowly/database/schema/cosmetic/cosmetic-item";
import { redeemCode } from "@nowly/database/schema/redeem-code/redeem-code";

export const redeemCodeItem = pgTable(
  "redeem_code_items",
  {
    codeId: text("code_id").notNull(),
    itemId: text("item_id").notNull()
  },
  (table) => [
    primaryKey({
      name: "redeem_code_items_pkey",
      columns: [table.codeId, table.itemId]
    }),
    index("redeem_code_items_item_id_idx").on(table.itemId),
    foreignKey({
      name: "redeem_code_items_code_id_fkey",
      columns: [table.codeId],
      foreignColumns: [redeemCode.id]
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      name: "redeem_code_items_item_id_fkey",
      columns: [table.itemId],
      foreignColumns: [cosmeticItem.id]
    })
      .onUpdate("cascade")
      .onDelete("restrict")
  ]
);