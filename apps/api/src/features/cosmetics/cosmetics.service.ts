import { getDb } from "@/db/client";
import { user } from "@nowly/database/schema/auth";
import { cosmeticClaim, cosmeticItem, cosmeticOffer } from "@nowly/database/schema/cosmetic";
import { dayIn, offerConditionSchema, offerState, type ClaimError, type CosmeticItem, type OfferCondition, type OfferState } from "@nowly/shared/cosmetic-offers";
import { and, asc, eq, inArray, isNull, like } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { communityStatus } from "@/features/discord-community/discord-community.service";
import { servesLegacyPackages } from "@/features/cosmetics/client-version";
import { cosmeticPackageUrl } from "@/features/cosmetics/cosmetic-storage";
import { issueReceipt, readReceipt, type Receipt } from "@/features/cosmetics/cosmetic-receipts";

type ItemRow = typeof cosmeticItem.$inferSelect;
type OfferRow = typeof cosmeticOffer.$inferSelect;

const RECEIPT_ID_BYTES = 16;

const isRecord = (value: unknown): value is Record<string, string> =>
  typeof value === "object" && value !== null && !Array.isArray(value) && Object.values(value).every((text) => typeof text === "string");

const packageOf = (row: ItemRow): CosmeticItem["package"] => {
  const legacy = servesLegacyPackages() ? row.legacy : null;

  return {
    url: legacy ? cosmeticPackageUrl(legacy.storageKey) : row.packageUrl,
    sha256: legacy?.sha256 ?? row.sha256,
    size: legacy?.size ?? row.size,
    signature: legacy?.signature ?? row.signature,
    signedAt: row.signedAt
  };
};

export const publicItem = (row: ItemRow): CosmeticItem => ({
  id: row.id,
  slug: row.slug,
  type: row.type,
  slot: row.slot,
  legendary: row.legendary,
  rarity: row.rarity as CosmeticItem["rarity"],
  name: isRecord(row.name) ? row.name : {},
  description: isRecord(row.description) ? row.description : {},
  version: row.version,
  package: packageOf(row)
});

export const conditionsOf = (value: unknown): OfferCondition[] =>
  Array.isArray(value)
    ? value.flatMap((condition) => {
        const parsed = offerConditionSchema.safeParse(condition);
        return parsed.success ? [parsed.data] : [];
      })
    : [];

const stateOf = (offer: OfferRow, now: Date, utcOffset = 0): OfferState => offerState(offer, now, utcOffset);

const liveOffers = async (where: ReturnType<typeof and>) =>
  getDb()
    .select({
      offer: cosmeticOffer,
      item: cosmeticItem
    })
    .from(cosmeticOffer)
    .innerJoin(cosmeticItem, eq(cosmeticOffer.itemId, cosmeticItem.id))
    .where(and(eq(cosmeticOffer.status, "published"), isNull(cosmeticItem.retiredAt), where));

export const offerStates = async (keys: string[], now: Date, utcOffset = 0) => {
  const rows = await liveOffers(and(inArray(cosmeticOffer.key, keys), inArray(cosmeticOffer.kind, ["button", "gift"])));

  return rows
    .filter(({ offer }) => !isStaffOnly(offer))
    .map(({ offer }) => ({
      key: offer.key,
      state: stateOf(offer, now, utcOffset)
    }));
};

const isStaffOnly = (offer: OfferRow) => conditionsOf(offer.conditions).some(({ type }) => type === "staff");

export const currentOffers = async (now: Date, staff = false, utcOffset = 0) => {
  const rows = await liveOffers(inArray(cosmeticOffer.kind, ["gift", "decor"]));

  const open = rows
    .filter(({ offer }) => stateOf(offer, now, utcOffset) === "open" && (staff || !isStaffOnly(offer)))
    .sort((a, b) => a.offer.opensOn.localeCompare(b.offer.opensOn));

  return {
    gifts: open
      .filter(({ offer }) => offer.kind === "gift")
      .map(({ offer }) => ({
        key: offer.key,
        title: isRecord(offer.title) ? offer.title : {},
        state: "open" as const
      })),
    decors: open
      .filter(({ offer }) => offer.kind === "decor")
      .map(({ offer, item }) => ({
        key: offer.key,
        item: publicItem(item)
      }))
  };
};

export type ClaimResult = {
  ok: true;
  key: string;
  item: CosmeticItem;
  alreadyOwned: boolean;
  receipt: string | null;
} | {
  ok: false;
  error: ClaimError;
};

const isBooster = async (userId: string): Promise<boolean> => {
  const [row] = await getDb().select({ discordId: user.discordId }).from(user).where(eq(user.id, userId)).limit(1);

  return row?.discordId ? (await communityStatus(row.discordId)).boosting : false;
};

const meetsPrefix = async (prefix: string, userId: string | null, receipts: Receipt[]) => {
  if (receipts.some((receipt) => receipt.key.startsWith(prefix))) return true;

  if (!userId) return false;

  const [found] = await getDb()
    .select({ id: cosmeticClaim.id })
    .from(cosmeticClaim)
    .where(and(eq(cosmeticClaim.userId, userId), like(cosmeticClaim.offerKey, `${prefix.replace(/[%_\\]/g, "")}%`)))
    .limit(1);

  return Boolean(found);
};

export const claimOffer = async ({ key, userId, staff = false, receipts: rawReceipts, now, utcOffset = 0 }: {
  key: string;
  userId: string | null;
  staff?: boolean;
  receipts: unknown[];
  now: Date;
  utcOffset?: number;
}): Promise<ClaimResult> => {
  const [row] = await liveOffers(and(eq(cosmeticOffer.key, key), inArray(cosmeticOffer.kind, ["button", "gift"])));

  if (!row) return {
    ok: false,
    error: "UNKNOWN_OFFER"
  };

  const { offer, item } = row;

  if (stateOf(offer, now, utcOffset) !== "open") return {
    ok: false,
    error: "NOT_OPEN"
  };

  const receipts = rawReceipts.flatMap((value) => {
    const receipt = readReceipt(value);
    return receipt ? [receipt] : [];
  });

  for (const condition of conditionsOf(offer.conditions)) {
    if (condition.type === "signedIn" && !userId) return {
      ok: false,
      error: "SIGN_IN_REQUIRED"
    };

    if (condition.type === "staff" && !staff) return {
      ok: false,
      error: userId ? "CONDITION_NOT_MET" : "SIGN_IN_REQUIRED"
    };

    if (condition.type === "boosting" && (!userId || !(await isBooster(userId)))) return {
      ok: false,
      error: userId ? "CONDITION_NOT_MET" : "SIGN_IN_REQUIRED"
    };

    if (condition.type === "claimedPrefix" && !(await meetsPrefix(condition.prefix, userId, receipts))) return {
      ok: false,
      error: "CONDITION_NOT_MET"
    };
  }

  const day = dayIn(offer.timeZone, now, utcOffset);
  const id = randomBytes(RECEIPT_ID_BYTES).toString("base64url");

  if (userId) {
    const inserted = await getDb()
      .insert(cosmeticClaim)
      .values({
        id,
        offerKey: key,
        itemId: item.id,
        userId,
        day
      })
      .onConflictDoNothing({
        target: [cosmeticClaim.userId, cosmeticClaim.offerKey]
      })
      .returning({ id: cosmeticClaim.id });

    if (inserted.length > 0) return {
      ok: true,
      key,
      item: publicItem(item),
      alreadyOwned: false,
      receipt: null
    };

    const [owned] = await getDb()
      .select({ item: cosmeticItem })
      .from(cosmeticClaim)
      .innerJoin(cosmeticItem, eq(cosmeticClaim.itemId, cosmeticItem.id))
      .where(and(eq(cosmeticClaim.userId, userId), eq(cosmeticClaim.offerKey, key)))
      .limit(1);

    return {
      ok: true,
      key,
      item: publicItem(owned?.item ?? item),
      alreadyOwned: true,
      receipt: null
    };
  }

  const receipt = issueReceipt({
    id,
    key,
    item: item.id,
    day
  });

  if (receipt) await getDb().insert(cosmeticClaim).values({
    id,
    offerKey: key,
    itemId: item.id,
    userId: null,
    day
  });

  return {
    ok: true,
    key,
    item: publicItem(item),
    alreadyOwned: false,
    receipt
  };
};

export const listLocker = async (userId: string) => {
  const rows = await getDb()
    .select({
      claim: cosmeticClaim,
      item: cosmeticItem
    })
    .from(cosmeticClaim)
    .innerJoin(cosmeticItem, eq(cosmeticClaim.itemId, cosmeticItem.id))
    .where(eq(cosmeticClaim.userId, userId))
    .orderBy(asc(cosmeticClaim.createdAt));

  return rows.map(({ claim, item }) => ({
    key: claim.offerKey,
    item: publicItem(item),
    claimedAt: claim.createdAt.toISOString()
  }));
};

export const importReceipts = async (userId: string, values: unknown[]): Promise<number> => {
  const receipts = values.flatMap((value) => {
    const receipt = readReceipt(value);
    return receipt ? [receipt] : [];
  });

  let imported = 0;

  await getDb().transaction(async (tx) => {
    for (const receipt of receipts) {
      const [owned] = await tx
        .select({ id: cosmeticClaim.id })
        .from(cosmeticClaim)
        .where(and(eq(cosmeticClaim.userId, userId), eq(cosmeticClaim.offerKey, receipt.key)))
        .limit(1);

      if (owned) continue;

      const updated = await tx
        .update(cosmeticClaim)
        .set({ userId })
        .where(
          and(eq(cosmeticClaim.id, receipt.id), eq(cosmeticClaim.offerKey, receipt.key), eq(cosmeticClaim.itemId, receipt.item), isNull(cosmeticClaim.userId))
        )
        .returning({ id: cosmeticClaim.id });
      imported += updated.length;
    }
  });

  return imported;
};

export const exportCosmeticClaims = async (userId: string) =>
  (await listLocker(userId)).map(({ key, item, claimedAt }) => ({
    key,
    itemId: item.id,
    slug: item.slug,
    claimedAt
  }));