import { getDb } from "@/db/client";
import { recordAdminAction, type AuditActor } from "@/features/admin/audit.service";
import { publicItem } from "@/features/cosmetics/cosmetics.service";
import type { Executor } from "@nowly/database/client";
import { cosmeticClaim, cosmeticItem, cosmeticOffer } from "@nowly/database/schema/cosmetic";
import { redeemCode, redeemCodeItem, redeemCodeUse } from "@nowly/database/schema/redeem-code";
import { serverEnv } from "@nowly/env/server";
import type { CosmeticItem } from "@nowly/shared/cosmetic-offers";
import { redeemFingerprint, formatRedeemCode, normalizeRedeemCode, REDEEM_CODE_ALPHABET, REDEEM_CODE_LENGTH, type AdminRedeemCode, type RedeemCodeCreate, type RedeemCodeUpdate } from "@nowly/shared/redeem-codes";
import { and, desc, eq, gt, inArray, isNull, lt, lte, or, sql } from "drizzle-orm";
import { createHmac, randomBytes, randomInt } from "node:crypto";

const secret = (): string | null => serverEnv.REDEEM_CODE_SECRET ?? null;

export const canRedeem = (): boolean => secret() !== null;

// The hash is keyed: a leaked database cannot be used to test guesses offline.
const hashCode = (normalized: string, key: string): string => createHmac("sha256", key).update(normalized).digest("base64url");

const generateCode = (): string => Array.from({ length: REDEEM_CODE_LENGTH }, () => REDEEM_CODE_ALPHABET[randomInt(REDEEM_CODE_ALPHABET.length)]).join("");

const offerKeyOf = (itemId: string): string => `redeem-${itemId}`;

type Row = typeof redeemCode.$inferSelect;

const iso = (date: Date | null): string | null => date?.toISOString() ?? null;

const toAdmin = (row: Row, items: AdminRedeemCode["items"]): AdminRedeemCode => ({
  id: row.id,
  hint: row.hint,
  fingerprint: row.fingerprint,
  label: row.label,
  maxUses: row.maxUses,
  usedCount: row.usedCount,
  startsAt: iso(row.startsAt),
  expiresAt: iso(row.expiresAt),
  disabledAt: iso(row.disabledAt),
  createdBy: row.createdBy,
  createdAt: row.createdAt.toISOString(),
  items
});

const itemsOf = async (executor: Executor, ids: string[]) => {
  const rows = ids.length
    ? await executor
        .select({
          codeId: redeemCodeItem.codeId,
          id: cosmeticItem.id,
          slug: cosmeticItem.slug
        })
        .from(redeemCodeItem)
        .innerJoin(cosmeticItem, eq(redeemCodeItem.itemId, cosmeticItem.id))
        .where(inArray(redeemCodeItem.codeId, ids))
        .orderBy(cosmeticItem.slug)
    : [];
  const byCode = new Map<string, AdminRedeemCode["items"]>();

  for (const { codeId, id, slug } of rows)
    byCode.set(codeId, [
      ...(byCode.get(codeId) ?? []),
      { id, slug }
    ]);

  return byCode;
};

export const listCodes = async (): Promise<AdminRedeemCode[]> => {
  const rows = await getDb().select().from(redeemCode).orderBy(desc(redeemCode.createdAt));

  const items = await itemsOf(
    getDb(),
    rows.map(({ id }) => id)
  );
  return rows.map((row) => toAdmin(row, items.get(row.id) ?? []));
};

const allItemsExist = async (executor: Executor, ids: string[]): Promise<boolean> => {
  const found = await executor.select({ id: cosmeticItem.id }).from(cosmeticItem).where(inArray(cosmeticItem.id, ids));
  return found.length === new Set(ids).size;
};

export type CreateResult = {
  ok: true;
  code: string;
  entry: AdminRedeemCode;
} | {
  ok: false;
  error: "UNKNOWN_ITEM" | "CODE_TAKEN" | "REDEEM_UNAVAILABLE";
};

export const createCode = async (actor: AuditActor, input: RedeemCodeCreate): Promise<CreateResult> => {
  const key = secret();

  if (!key) return {
    ok: false,
    error: "REDEEM_UNAVAILABLE"
  };

  const normalized = input.code ?? generateCode();
  const itemIds = [...new Set(input.itemIds)];

  return getDb().transaction(async (tx) => {
    if (!(await allItemsExist(tx, itemIds))) return {
      ok: false,
      error: "UNKNOWN_ITEM"
    };

    const [row] = await tx
      .insert(redeemCode)
      .values({
        id: randomBytes(9).toString("base64url"),
        codeHash: hashCode(normalized, key),
        hint: normalized.slice(-4),
        fingerprint: await redeemFingerprint(normalized),
        label: input.label,
        maxUses: input.maxUses,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        createdBy: actor.kind === "user" ? actor.userId : null
      })
      .onConflictDoNothing({ target: redeemCode.codeHash })
      .returning();

    if (!row) return {
      ok: false,
      error: "CODE_TAKEN"
    };

    await tx.insert(redeemCodeItem).values(
      itemIds.map((itemId) => ({
        codeId: row.id,
        itemId
      }))
    );
    await recordAdminAction(tx, actor, {
      action: "redeem-code.create",
      targetType: "redeem-code",
      targetId: row.id,
      details: {
        label: row.label,
        itemIds,
        maxUses: row.maxUses,
        custom: input.code !== undefined
      }
    });

    const items = (await itemsOf(tx, [row.id])).get(row.id) ?? [];
    return {
      ok: true,
      code: formatRedeemCode(normalized),
      entry: toAdmin(row, items)
    };
  });
};

export const updateCode = async (
  actor: AuditActor,
  id: string,
  patch: RedeemCodeUpdate
): Promise<
  | {
      ok: true;
      entry: AdminRedeemCode;
    }
  | {
      ok: false;
      error: "NOT_FOUND" | "UNKNOWN_ITEM" | "INVALID_WINDOW";
    }
> =>
  getDb().transaction(async (tx) => {
    const { itemIds, disabled, ...rest } = patch;
    const ids = itemIds ? [...new Set(itemIds)] : null;

    if (ids && !(await allItemsExist(tx, ids))) return {
      ok: false,
      error: "UNKNOWN_ITEM"
    };

    const [before] = await tx.select().from(redeemCode).where(eq(redeemCode.id, id)).for("update");

    if (!before) return {
      ok: false,
      error: "NOT_FOUND"
    };

    const set: Partial<typeof redeemCode.$inferInsert> = {};

    if (rest.label !== undefined) set.label = rest.label;

    if (rest.maxUses !== undefined) set.maxUses = rest.maxUses;

    if (rest.startsAt !== undefined) set.startsAt = rest.startsAt ? new Date(rest.startsAt) : null;

    if (rest.expiresAt !== undefined) set.expiresAt = rest.expiresAt ? new Date(rest.expiresAt) : null;

    if (disabled !== undefined) set.disabledAt = disabled ? (before.disabledAt ?? new Date()) : null;

    const window = {
      startsAt: set.startsAt === undefined ? before.startsAt : set.startsAt,
      expiresAt: set.expiresAt === undefined ? before.expiresAt : set.expiresAt
    };

    if (window.startsAt && window.expiresAt && window.startsAt >= window.expiresAt) return {
      ok: false,
      error: "INVALID_WINDOW"
    };

    const [row] = Object.keys(set).length ? await tx.update(redeemCode).set(set).where(eq(redeemCode.id, id)).returning() : [before];

    if (ids) {
      await tx.delete(redeemCodeItem).where(eq(redeemCodeItem.codeId, id));
      await tx.insert(redeemCodeItem).values(
        ids.map((itemId) => ({
          codeId: id,
          itemId
        }))
      );
    }

    await recordAdminAction(tx, actor, {
      action: disabled === true && before.disabledAt === null ? "redeem-code.disable" : "redeem-code.update",
      targetType: "redeem-code",
      targetId: id,
      details: { ...rest, ...(ids ? { itemIds: ids } : {}), ...(disabled === undefined ? {} : { disabled }) }
    });

    const items = (await itemsOf(tx, [id])).get(id) ?? [];
    return {
      ok: true,
      entry: toAdmin(row, items)
    };
  });

export const deleteCode = async (actor: AuditActor, id: string): Promise<boolean> =>
  getDb().transaction(async (tx) => {
    const [row] = await tx.delete(redeemCode).where(eq(redeemCode.id, id)).returning({ id: redeemCode.id });

    if (!row) return false;

    await recordAdminAction(tx, actor, {
      action: "redeem-code.delete",
      targetType: "redeem-code",
      targetId: id
    });
    return true;
  });

class InvalidCode extends Error {}

export type RedeemResult = {
  ok: true;
  items: {
    item: CosmeticItem;
    alreadyOwned: boolean;
  }[];
} | {
  ok: false;
  error: "INVALID_CODE" | "REDEEM_UNAVAILABLE";
};

// Every refusal (unknown, expired, not started, exhausted, disabled, already used) is the same INVALID_CODE.
export const redeemCodeFor = async (userId: string, rawCode: string, now: Date): Promise<RedeemResult> => {
  const key = secret();

  if (!key) return {
    ok: false,
    error: "REDEEM_UNAVAILABLE"
  };

  const hash = hashCode(normalizeRedeemCode(rawCode), key);

  try {
    return await getDb().transaction(async (tx) => {
      const [code] = await tx
        .update(redeemCode)
        .set({ usedCount: sql`${redeemCode.usedCount} + 1` })
        .where(
          and(
            eq(redeemCode.codeHash, hash),
            isNull(redeemCode.disabledAt),
            or(isNull(redeemCode.maxUses), lt(redeemCode.usedCount, redeemCode.maxUses)),
            or(isNull(redeemCode.startsAt), lte(redeemCode.startsAt, now)),
            or(isNull(redeemCode.expiresAt), gt(redeemCode.expiresAt, now))
          )
        )
        .returning({ id: redeemCode.id });

      if (!code) throw new InvalidCode();

      const used = await tx
        .insert(redeemCodeUse)
        .values({
          codeId: code.id,
          userId,
          usedAt: now
        })
        .onConflictDoNothing()
        .returning({ codeId: redeemCodeUse.codeId });

      if (used.length === 0) throw new InvalidCode();

      const granted = await tx
        .select({ item: cosmeticItem })
        .from(redeemCodeItem)
        .innerJoin(cosmeticItem, eq(redeemCodeItem.itemId, cosmeticItem.id))
        .where(and(eq(redeemCodeItem.codeId, code.id), isNull(cosmeticItem.retiredAt)))
        .orderBy(cosmeticItem.slug);

      const owned = new Set(
        (
          await tx
            .select({ itemId: cosmeticClaim.itemId })
            .from(cosmeticClaim)
            .where(
              and(
                eq(cosmeticClaim.userId, userId),
                inArray(
                  cosmeticClaim.itemId,
                  granted.map(({ item }) => item.id)
                )
              )
            )
        ).map(({ itemId }) => itemId)
      );
      const day = now.toISOString().slice(0, 10);

      for (const { item } of granted) {
        if (owned.has(item.id)) continue;

        // Claims hang on an offer key: a closed offer per item keeps them out of every public offer list.
        await tx
          .insert(cosmeticOffer)
          .values({
            key: offerKeyOf(item.id),
            kind: "button",
            status: "closed",
            itemId: item.id,
            opensOn: day
          })
          .onConflictDoNothing({ target: cosmeticOffer.key });
        await tx
          .insert(cosmeticClaim)
          .values({
            id: randomBytes(16).toString("base64url"),
            offerKey: offerKeyOf(item.id),
            itemId: item.id,
            userId,
            day
          })
          .onConflictDoNothing({
            target: [cosmeticClaim.userId, cosmeticClaim.offerKey]
          });
      }

      return {
        ok: true as const,
        items: granted.map(({ item }) => ({
          item: publicItem(item),
          alreadyOwned: owned.has(item.id)
        }))
      };
    });
  } catch (error) {
    if (error instanceof InvalidCode) return {
      ok: false,
      error: "INVALID_CODE"
    };

    throw error;
  }
};