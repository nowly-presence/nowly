import { getDb } from "@/db/client";
import { recordAdminAction, type AuditActor } from "@/features/admin/audit.service";
import { hasTranslator, MAX_TRANSLATION_BATCH_CHARACTERS, translateTexts } from "@/shared/translation";
import { extensionBlock } from "@nowly/database/schema/extension-block";
import { ANNOUNCEMENT_LOCALES } from "@nowly/shared/announcements";
import { blockMatches, blockReachesLegacyVersions, EXTENSION_BLOCK_MIN_VERSION, type ExtensionBlock, type ExtensionBlockPublic, type ExtensionStore } from "@nowly/shared/extension-blocks";
import { desc, eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";

const TRANSLATION_WAIT_MS = 20_000;

type Row = typeof extensionBlock.$inferSelect;

export type BlockWarning = {
  code: "LEGACY_VERSIONS_CANNOT_REACT";
  message: string;
};

export type AdminBlock = ExtensionBlock & {
  warning: BlockWarning | null;
};

export type BlockFields = Pick<ExtensionBlock, "versions" | "below" | "store" | "message" | "note">;

const toBlock = (row: Row): ExtensionBlock => ({
  id: row.id,
  status: row.status as ExtensionBlock["status"],
  versions: row.versions as string[],
  below: row.below,
  store: row.store as ExtensionBlock["store"],
  message: row.message as ExtensionBlock["message"],
  note: row.note,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
  createdBy: row.createdBy
});

export const toAdminBlock = (block: ExtensionBlock): AdminBlock => ({
  ...block,
  warning: blockReachesLegacyVersions(block)
    ? {
        code: "LEGACY_VERSIONS_CANNOT_REACT",
        message: `Versions older than ${EXTENSION_BLOCK_MIN_VERSION} have no block screen and will not react to this block.`
      }
    : null
});

// Fills the locales the editor left empty; fails soft (English only).
const withTranslations = async (message: Record<string, string>, translate: boolean): Promise<Record<string, string>> => {
  const missing = ANNOUNCEMENT_LOCALES.filter((locale) => !message[locale]);

  if (!translate || !hasTranslator() || missing.length === 0) return message;

  try {
    const translations = await translateTexts([message.en], {
      from: "en",
      to: [...missing],
      terms: ["Nowly"],
      maxWaitMs: TRANSLATION_WAIT_MS,
      maxBatchCharacters: MAX_TRANSLATION_BATCH_CHARACTERS
    });

    const result = { ...message };

    for (const [locale, values] of translations) if (values[0]?.trim()) result[locale] = values[0].trim();

    return result;
  } catch (error) {
    console.warn("Extension block translation failed", error);
    return message;
  }
};

export const listBlocks = async (): Promise<AdminBlock[]> => {
  const rows = await getDb().select().from(extensionBlock).orderBy(desc(extensionBlock.createdAt));
  return rows.map((row) => toAdminBlock(toBlock(row)));
};

export const createBlock = async (actor: AuditActor, fields: BlockFields, translate: boolean): Promise<AdminBlock> => {
  const message = await withTranslations(fields.message as Record<string, string>, translate);

  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .insert(extensionBlock)
      .values({
        id: randomBytes(9).toString("base64url"),
        ...fields,
        message,
        createdBy: actor.kind === "user" ? actor.userId : null
      })
      .returning();
    await recordAdminAction(tx, actor, {
      action: "extension-block.create",
      targetType: "extension-block",
      targetId: row.id,
      details: {
        versions: fields.versions,
        below: fields.below,
        store: fields.store
      }
    });
    return toAdminBlock(toBlock(row));
  });
};

export const updateBlock = async (actor: AuditActor, id: string, fields: BlockFields, translate: boolean): Promise<AdminBlock | null> => {
  const message = await withTranslations(fields.message as Record<string, string>, translate);

  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .update(extensionBlock)
      .set({ ...fields, message })
      .where(eq(extensionBlock.id, id))
      .returning();

    if (!row) return null;

    await recordAdminAction(tx, actor, {
      action: "extension-block.update",
      targetType: "extension-block",
      targetId: id,
      details: {
        versions: fields.versions,
        below: fields.below,
        store: fields.store
      }
    });
    return toAdminBlock(toBlock(row));
  });
};

// Lift and re-activate share the status write; only a lift has its own audit action.
export const setBlockStatus = async (actor: AuditActor, id: string, status: "active" | "lifted"): Promise<AdminBlock | null> =>
  getDb().transaction(async (tx) => {
    const [row] = await tx.update(extensionBlock).set({ status }).where(eq(extensionBlock.id, id)).returning();

    if (!row) return null;

    await recordAdminAction(tx, actor, {
      action: status === "lifted" ? "extension-block.lift" : "extension-block.update",
      targetType: "extension-block",
      targetId: id,
      details: { status }
    });
    return toAdminBlock(toBlock(row));
  });

export const deleteBlock = async (actor: AuditActor, id: string): Promise<boolean> =>
  getDb().transaction(async (tx) => {
    const [row] = await tx.delete(extensionBlock).where(eq(extensionBlock.id, id)).returning({ id: extensionBlock.id });

    if (!row) return false;

    await recordAdminAction(tx, actor, {
      action: "extension-block.delete",
      targetType: "extension-block",
      targetId: id
    });
    return true;
  });

// Public answer: only the newest matching block's message. Never ids, notes, authors or the list.
export const checkBlocked = async (version: string, store: ExtensionStore | null): Promise<ExtensionBlockPublic> => {
  const rows = await getDb().select().from(extensionBlock).where(eq(extensionBlock.status, "active")).orderBy(desc(extensionBlock.createdAt));

  const hit = rows.map(toBlock).find((block) => blockMatches(block, version, store));
  return hit ? { blocked: true, message: hit.message as Record<string, string> } : { blocked: false, message: null };
};