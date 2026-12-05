import { getDb } from "@/db/client";
import { recordAdminAction, type AuditActor } from "@/features/admin/audit.service";
import { featureFlag } from "@nowly/database/schema/feature-flag";
import type { FeatureFlag, FeatureFlagInput, FeatureFlagsPublic } from "@nowly/shared/feature-flags";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { randomInt } from "node:crypto";

const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

const newId = (): string => `f_${Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

const toFlag = (row: typeof featureFlag.$inferSelect): FeatureFlag => ({
  id: row.id,
  label: row.label,
  note: row.note,
  percent: row.percent,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
  createdBy: row.createdBy,
  publishedAt: row.publishedAt?.toISOString() ?? null
});

export const listFlags = async (): Promise<FeatureFlag[]> => (await getDb().select().from(featureFlag).orderBy(desc(featureFlag.createdAt))).map(toFlag);

export const createFlag = (actor: AuditActor, input: FeatureFlagInput): Promise<FeatureFlag> =>
  getDb().transaction(async (tx) => {
    const [row] = await tx
      .insert(featureFlag)
      .values({
        ...input,
        id: newId(),
        createdBy: actor.kind === "user" ? actor.userId : null
      })
      .returning();
    await recordAdminAction(tx, actor, {
      action: "feature-flag.create",
      targetType: "feature-flag",
      targetId: row.id,
      details: {
        label: input.label,
        percent: input.percent
      }
    });
    return toFlag(row);
  });

export const updateFlag = (actor: AuditActor, id: string, input: FeatureFlagInput): Promise<FeatureFlag | null> =>
  getDb().transaction(async (tx) => {
    const [row] = await tx
      .update(featureFlag)
      .set(input)
      .where(and(eq(featureFlag.id, id), isNull(featureFlag.publishedAt)))
      .returning();

    if (!row) return null;

    await recordAdminAction(tx, actor, {
      action: "feature-flag.update",
      targetType: "feature-flag",
      targetId: id,
      details: {
        label: input.label,
        percent: input.percent
      }
    });
    return toFlag(row);
  });

// Only a flag that was rolled out can be published: publishing a fresh one has no point.
export const publishFlag = (actor: AuditActor, id: string): Promise<FeatureFlag | null> =>
  getDb().transaction(async (tx) => {
    const [row] = await tx
      .update(featureFlag)
      .set({
        percent: 100,
        publishedAt: new Date()
      })
      .where(and(eq(featureFlag.id, id), isNull(featureFlag.publishedAt), gt(featureFlag.percent, 0)))
      .returning();

    if (!row) return null;

    await recordAdminAction(tx, actor, {
      action: "feature-flag.publish",
      targetType: "feature-flag",
      targetId: id,
      details: { label: row.label }
    });
    return toFlag(row);
  });

export const deleteFlag = (actor: AuditActor, id: string): Promise<boolean> =>
  getDb().transaction(async (tx) => {
    const [row] = await tx.delete(featureFlag).where(eq(featureFlag.id, id)).returning({ id: featureFlag.id });

    if (!row) return false;

    await recordAdminAction(tx, actor, {
      action: "feature-flag.delete",
      targetType: "feature-flag",
      targetId: id
    });
    return true;
  });

// Public answer: opaque id to percentage. Never labels, notes or authors.
export const publicFlags = async (): Promise<FeatureFlagsPublic> => ({
  flags: Object.fromEntries(
    (
      await getDb()
        .select({
          id: featureFlag.id,
          percent: featureFlag.percent
        })
        .from(featureFlag)
    ).map(({ id, percent }) => [id, percent])
  )
});