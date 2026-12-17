UPDATE "cosmetic_items"
SET "rarity" = CASE
  WHEN "slug" IN ('steve', 'pixel') THEN 'exclusive'
  WHEN "slug" = 'token-2026' THEN 'unique'
  WHEN "id" IN (
    SELECT "item_id" FROM "cosmetic_offers"
    WHERE "item_id" IS NOT NULL AND ("key" LIKE 'avent-2026-%' OR "key" = 'noel-2026')
  ) THEN 'unique'
  WHEN "legendary" THEN 'legendary'
  ELSE 'common'
END;
