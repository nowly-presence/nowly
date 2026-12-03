import { foreignKey, index, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "@nowly/database/schema/auth/user";
import { redeemCode } from "@nowly/database/schema/redeem-code/redeem-code";

export const redeemCodeUse = pgTable(
  "redeem_code_uses",
  {
    codeId: text("code_id").notNull(),
    userId: text("user_id").notNull(),
    usedAt: timestamp("used_at", {
      withTimezone: true,
      precision: 6
    })
      .defaultNow()
      .notNull()
  },
  (table) => [
    primaryKey({
      name: "redeem_code_uses_pkey",
      columns: [table.codeId, table.userId]
    }),
    index("redeem_code_uses_user_id_idx").on(table.userId),
    foreignKey({
      name: "redeem_code_uses_code_id_fkey",
      columns: [table.codeId],
      foreignColumns: [redeemCode.id]
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      name: "redeem_code_uses_user_id_fkey",
      columns: [table.userId],
      foreignColumns: [user.id]
    })
      .onUpdate("cascade")
      .onDelete("cascade")
  ]
);