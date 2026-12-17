import { getDb } from "@/db/client";
import { recordAdminAction, type AuditActor } from "@/features/admin/audit.service";
import { canonicalJson, sha256Base64Url, signPresenceRelease } from "@/shared/crypto.service";
import { hasTranslator, MAX_TRANSLATION_BATCH_CHARACTERS, translateTexts } from "@/shared/translation";
import { cosmeticClaim, cosmeticItem, cosmeticOffer, type CosmeticLegacyPackage as CosmeticLegacy } from "@nowly/database/schema/cosmetic";
import { ANNOUNCEMENT_LOCALES } from "@nowly/shared/announcements";
import { cosmeticPackageSchema, type CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { cosmeticSignedPayload, COSMETIC_RARITIES, itemStatus, offerConditionSchema, offerDaySchema, offerKeySchema, offerTimeZoneSchema, OFFER_KINDS, OFFER_STATUSES } from "@nowly/shared/cosmetic-offers";
import { count, desc, eq, notLike } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { cosmeticPackageUrl, deleteCosmeticPackage, putCosmeticPackage, readCosmeticPackage } from "@/features/cosmetics/cosmetic-storage";
import { publicItem } from "@/features/cosmetics/cosmetics.service";

const CODE_BYTES = 6;
const ID_BYTES = 12;
const TRANSLATION_WAIT_MS = 20_000;

const CATEGORIES: Record<string, string> = {
  theme: "themes",
  companion: "companions",
  ambience: "ambiences",
  style: "effects",
  "calendar-style": "calendars",
  decor: "decors"
};

const nameSchema = z.string().trim().min(1).max(80);

export const ItemUploadSchema = z.strictObject({
  package: cosmeticPackageSchema,
  name: nameSchema,
  description: z.string().trim().max(300).default(""),
  names: z.partialRecord(z.enum(ANNOUNCEMENT_LOCALES), nameSchema).optional(),
  descriptions: z.partialRecord(z.enum(ANNOUNCEMENT_LOCALES), z.string().trim().min(1).max(300)).optional(),
  legendary: z.boolean().default(false),
  rarity: z.enum(COSMETIC_RARITIES).optional(),
  translate: z.boolean().default(true)
});

export const ItemPatchSchema = z.strictObject({
  name: z.partialRecord(z.enum(ANNOUNCEMENT_LOCALES), nameSchema).optional(),
  description: z.partialRecord(z.enum(ANNOUNCEMENT_LOCALES), z.string().trim().min(1).max(300)).optional(),
  legendary: z.boolean().optional(),
  rarity: z.enum(COSMETIC_RARITIES).optional(),
  retired: z.boolean().optional()
});

export const OfferInputSchema = z
  .strictObject({
    key: offerKeySchema,
    kind: z.enum(OFFER_KINDS),
    status: z.enum(OFFER_STATUSES),
    itemId: z.string().min(1).nullable(),
    opensOn: offerDaySchema,
    closesOn: offerDaySchema.nullable(),
    timeZone: offerTimeZoneSchema.default("local"),
    conditions: z.array(offerConditionSchema).max(8).default([]),
    title: z.partialRecord(z.enum(ANNOUNCEMENT_LOCALES), z.string().trim().min(1).max(120)).default({}),
    note: z.string().trim().max(300).default("")
  })
  .refine((offer) => offer.closesOn === null || offer.closesOn >= offer.opensOn, {
    path: ["closesOn"]
  })
  .refine((offer) => offer.status !== "published" || offer.itemId !== null, {
    path: ["itemId"]
  });

export type OfferInput = z.infer<typeof OfferInputSchema>;

const categoryOf = ({ manifest }: CosmeticPackage) => CATEGORIES[manifest.type === "cosmetic" ? (manifest.slot ?? "style") : manifest.type];

export const storageKeyOf = (pack: CosmeticPackage, now: Date, code: string) => {
  const date = now.toISOString().slice(0, 10).replaceAll("-", "_");
  return `cosmetics/${categoryOf(pack)}/${date}_${pack.manifest.id.replaceAll("-", "_")}-${code}/package.json`;
};

const translated = async (texts: string[], translate: boolean): Promise<Record<string, string>[]> => {
  const results = texts.map((text) => (text ? { en: text } : {}) as Record<string, string>);

  if (!translate || !hasTranslator()) return results;

  const targets = ANNOUNCEMENT_LOCALES.filter((locale) => locale !== "en");
  const present = texts.map((text, index) => [text, index] as const).filter(([text]) => text);

  try {
    const translations = await translateTexts(
      present.map(([text]) => text),
      {
        from: "en",
        to: [...targets],
        terms: ["Nowly"],
        maxWaitMs: TRANSLATION_WAIT_MS,
        maxBatchCharacters: MAX_TRANSLATION_BATCH_CHARACTERS
      }
    );

    for (const [locale, values] of translations)
      values.forEach((value, position) => {
        if (value?.trim()) results[present[position][1]][locale] = value.trim();
      });
  } catch (error) {
    console.warn("Cosmetic text translation failed", error);
  }

  return results;
};

const withTranslatedVariants = async (pack: CosmeticPackage, translate: boolean): Promise<CosmeticPackage> => {
  const pending = pack.manifest.variants.filter(({ name }) => name.en && ANNOUNCEMENT_LOCALES.some((locale) => !name[locale]));

  if (!translate || pending.length === 0 || !hasTranslator()) return pack;

  const results = await translated(
    pending.map(({ name }) => name.en),
    true
  );

  const byId = new Map(pending.map(({ id }, index) => [id, results[index]]));

  return {
    ...pack,
    manifest: {
      ...pack.manifest,
      variants: pack.manifest.variants.map((variant) => {
        const found = byId.get(variant.id);
        return found ? { ...variant, name: { ...found, ...variant.name } } : variant;
      })
    }
  };
};

// Released = claimed at least once, or offered publicly (now or before). Retirement is ignored: a retired item that was public stays released.
const isReleased = (row: typeof cosmeticItem.$inferSelect, claims: number, offers: (typeof cosmeticOffer.$inferSelect)[], now: Date) => {
  if (claims > 0) return true;

  const status = itemStatus(row.id, false, offers, now);
  return status === "public" || status === "ended";
};

const adminItem = (row: typeof cosmeticItem.$inferSelect, claims: number, released: boolean) => ({
  ...publicItem(row),
  storageKey: row.storageKey,
  hasPreview: row.hasPreview,
  manifest: row.manifest,
  retiredAt: row.retiredAt?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
  claims,
  released
});

const claimCounts = async (column: typeof cosmeticClaim.itemId | typeof cosmeticClaim.offerKey) => {
  const rows = await getDb()
    .select({
      id: column,
      total: count()
    })
    .from(cosmeticClaim)
    .groupBy(column);
  return new Map(rows.map(({ id, total }) => [id, total]));
};

export const listAdminItems = async (now = new Date()) => {
  const [rows, counts, offers] = await Promise.all([
    getDb().select().from(cosmeticItem).orderBy(desc(cosmeticItem.createdAt)),
    claimCounts(cosmeticClaim.itemId),
    getDb().select().from(cosmeticOffer)
  ]);
  return rows.map((row) => {
    const claims = counts.get(row.id) ?? 0;
    return adminItem(row, claims, isReleased(row, claims, offers, now));
  });
};

// Extensions before 2.6.3 refuse a manifest with `variants`: they get a second signed copy without it.
const legacyPackage = async ({ pack, id, version, signedAt, now }: {
  pack: CosmeticPackage;
  id: string;
  version: number;
  signedAt: string;
  now: Date;
}): Promise<CosmeticLegacy | null> => {
  if (pack.manifest.variants.length === 0) return null;

  const { variants: _variants, ...manifest } = pack.manifest;
  const body = JSON.stringify({ ...pack, manifest });
  const storageKey = storageKeyOf(pack, now, randomBytes(CODE_BYTES).toString("hex"));
  const sha256 = sha256Base64Url(body);

  await putCosmeticPackage(storageKey, body);

  return {
    storageKey,
    sha256,
    size: Buffer.byteLength(body),
    signature: signPresenceRelease(
      canonicalJson(
        cosmeticSignedPayload({
          id,
          slug: pack.manifest.id,
          version,
          sha256,
          signedAt
        })
      )
    )
  };
};

export const uploadItem = async (actor: AuditActor, input: z.infer<typeof ItemUploadSchema>, now = new Date()) => {
  const pack = await withTranslatedVariants(input.package, input.translate);

  const body = JSON.stringify(pack);
  const key = storageKeyOf(pack, now, randomBytes(CODE_BYTES).toString("hex"));
  const sha256 = sha256Base64Url(body);
  const signedAt = now.toISOString();
  const [existing] = await getDb().select().from(cosmeticItem).where(eq(cosmeticItem.slug, pack.manifest.id)).limit(1);

  const id = existing?.id ?? randomBytes(ID_BYTES).toString("base64url");
  const claims = existing ? ((await claimCounts(cosmeticClaim.itemId)).get(id) ?? 0) : 0;
  const released = existing ? isReleased(existing, claims, await getDb().select().from(cosmeticOffer), now) : false;
  // Not released yet: replace the package in place (same id and version, new file, new hash and signature).
  const inPlace = existing !== undefined && !released;
  const version = inPlace ? existing.version : (existing?.version ?? 0) + 1;
  const signature = signPresenceRelease(
    canonicalJson(
      cosmeticSignedPayload({
        id,
        slug: pack.manifest.id,
        version,
        sha256,
        signedAt
      })
    )
  );
  const keepTexts = existing && isSameText(existing.name, input.name) && isSameText(existing.description, input.description);
  const given = input.names !== undefined;
  const [name, description] = given
    ? [
        {
          ...input.names,
          en: input.name
        },
        { ...input.descriptions, ...(input.description ? { en: input.description } : {}) }
      ]
    : keepTexts
      ? [existing.name, existing.description]
      : await translated([input.name, input.description], input.translate);

  const legacy = await legacyPackage({ pack, id, version, signedAt, now });

  const keptRarity = existing && existing.rarity !== "legendary" ? existing.rarity : "common";
  const rarity = input.rarity ?? (input.legendary ? "legendary" : keptRarity);

  await putCosmeticPackage(key, body);

  const values = {
    slug: pack.manifest.id,
    type: pack.manifest.type,
    slot: pack.manifest.slot ?? null,
    name,
    description,
    legendary: rarity === "legendary",
    rarity,
    version,
    manifest: pack.manifest,
    storageKey: key,
    packageUrl: cosmeticPackageUrl(key),
    sha256,
    size: Buffer.byteLength(body),
    signature,
    signedAt,
    legacy,
    hasPreview: pack.files["preview.png"] !== undefined,
    retiredAt: null
  };

  const row = await getDb().transaction(async (tx) => {
    const [saved] = existing
      ? await tx.update(cosmeticItem).set(values).where(eq(cosmeticItem.id, id)).returning()
      : await tx
          .insert(cosmeticItem)
          .values({ id, ...values })
          .returning();
    await recordAdminAction(tx, actor, {
      action: existing ? "cosmetic.update" : "cosmetic.create",
      targetType: "cosmetic",
      targetId: id,
      details: {
        slug: pack.manifest.id,
        version,
        ...(existing ? { inPlace } : {})
      }
    });
    return saved;
  });

  if (inPlace && existing.legacy && existing.legacy.storageKey !== legacy?.storageKey) await deleteCosmeticPackage(existing.legacy.storageKey).catch((error) =>
    console.warn("Old legacy cosmetic package not deleted", error)
  );

  if (inPlace && existing.storageKey !== key) await deleteCosmeticPackage(existing.storageKey).catch((error) =>
    console.warn("Old cosmetic package not deleted", error)
  );

  return {
    item: adminItem(row, claims, released),
    inPlace
  };
};

const isSameText = (stored: unknown, english: string) =>
  typeof stored === "object" && stored !== null && (english ? "en" in stored && stored.en === english : !("en" in stored));

export const patchItem = async (actor: AuditActor, id: string, patch: z.infer<typeof ItemPatchSchema>) =>
  getDb().transaction(async (tx) => {
    const [current] = await tx.select().from(cosmeticItem).where(eq(cosmeticItem.id, id)).for("update");

    if (!current) return null;

    const flipped = patch.legendary !== undefined && patch.legendary !== (current.rarity === "legendary");
    const rarity = patch.rarity ?? (flipped ? (patch.legendary ? "legendary" : "common") : undefined);
    const legendary = patch.rarity === undefined && patch.legendary === undefined ? undefined : (rarity ?? current.rarity) === "legendary";

    const [row] = await tx
      .update(cosmeticItem)
      .set({
        ...(patch.name ? { name: { ...(current.name as Record<string, string>), ...patch.name } } : {}),
        ...(patch.description ? { description: { ...(current.description as Record<string, string>), ...patch.description } } : {}),
        ...(legendary === undefined ? {} : { legendary }),
        ...(rarity === undefined ? {} : { rarity }),
        ...(patch.retired === undefined ? {} : { retiredAt: patch.retired ? (current.retiredAt ?? new Date()) : null })
      })
      .where(eq(cosmeticItem.id, id))
      .returning();
    await recordAdminAction(tx, actor, {
      action: patch.retired === true ? "cosmetic.retire" : "cosmetic.update",
      targetType: "cosmetic",
      targetId: id,
      details: {
        slug: current.slug,
        ...(patch.retired === undefined ? {} : { retired: patch.retired })
      }
    });
    return row;
  });

export const readItemPackage = async (id: string) => {
  const [row] = await getDb().select({ storageKey: cosmeticItem.storageKey }).from(cosmeticItem).where(eq(cosmeticItem.id, id)).limit(1);
  return row ? readCosmeticPackage(row.storageKey) : null;
};

const adminOffer = (row: typeof cosmeticOffer.$inferSelect, claims: number) => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
  claims
});

export const listAdminOffers = async () => {
  const [rows, counts] = await Promise.all([
    getDb().select().from(cosmeticOffer).where(notLike(cosmeticOffer.key, "redeem-%")).orderBy(cosmeticOffer.key),
    claimCounts(cosmeticClaim.offerKey)
  ]);
  return rows.map((row) => adminOffer(row, counts.get(row.key) ?? 0));
};

export type OfferWriteError = "UNKNOWN_ITEM" | "HAS_CLAIMS";

export const putOffers = async (
  actor: AuditActor,
  offers: OfferInput[]
): Promise<
  | {
      ok: true;
      offers: ReturnType<typeof adminOffer>[];
    }
  | {
      ok: false;
      error: OfferWriteError;
      key: string;
    }
> =>
  getDb().transaction(async (tx) => {
    const saved: ReturnType<typeof adminOffer>[] = [];

    for (const offer of offers) {
      if (offer.itemId) {
        const [item] = await tx.select({ id: cosmeticItem.id }).from(cosmeticItem).where(eq(cosmeticItem.id, offer.itemId)).limit(1);

        if (!item) return {
          ok: false as const,
          error: "UNKNOWN_ITEM" as const,
          key: offer.key
        };
      }

      const [row] = await tx
        .insert(cosmeticOffer)
        .values(offer)
        .onConflictDoUpdate({
          target: cosmeticOffer.key,
          set: {
            ...offer,
            updatedAt: new Date()
          }
        })
        .returning();
      await recordAdminAction(tx, actor, {
        action: "cosmetic-offer.update",
        targetType: "cosmetic-offer",
        targetId: offer.key,
        details: {
          kind: offer.kind,
          status: offer.status,
          itemId: offer.itemId,
          opensOn: offer.opensOn,
          closesOn: offer.closesOn
        }
      });
      saved.push(adminOffer(row, 0));
    }

    return {
      ok: true as const,
      offers: saved
    };
  });

export const deleteOffer = async (actor: AuditActor, key: string): Promise<"deleted" | "missing" | "HAS_CLAIMS"> =>
  getDb().transaction(async (tx) => {
    const [claimed] = await tx.select({ id: cosmeticClaim.id }).from(cosmeticClaim).where(eq(cosmeticClaim.offerKey, key)).limit(1);

    if (claimed) return "HAS_CLAIMS";

    const deleted = await tx.delete(cosmeticOffer).where(eq(cosmeticOffer.key, key)).returning({ key: cosmeticOffer.key });

    if (deleted.length === 0) return "missing";

    await recordAdminAction(tx, actor, {
      action: "cosmetic-offer.delete",
      targetType: "cosmetic-offer",
      targetId: key
    });
    return "deleted";
  });