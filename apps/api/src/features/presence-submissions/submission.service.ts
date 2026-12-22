import { getDb } from "@/db/client";
import type { Executor } from "@nowly/database/client";
import { user } from "@nowly/database/schema/auth";
import { creatorPresence, presenceSubmission, presenceSubmissionEvent, presenceSubmissionReview, presenceSubmissionRevision } from "@nowly/database/schema/creator";
import { presence } from "@nowly/database/schema/presence";
import { buildTextFiles, diffDefinitions, explainDefinition, normalizeDraft, parseCreatorDefinition, presenceSlug, validateDraft, type CreatorDefinition, type CreatorDraft } from "@nowly/presence-creator";
import type { CreatorTestReport } from "@nowly/presence-creator/creator-types";
import { isEditableSubmissionStatus, OPEN_STATUSES } from "@nowly/presence-creator/creator-submission-policy";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { randomBytes, randomUUID } from "node:crypto";
import { recordStaffNotifications } from "@/features/notifications/notification.service";
import { sendPushNotifications } from "@/features/notifications/notification.push";
import { getHostList } from "@/features/safety/host-lists";
import { hasObjectStorage } from "@/shared/object-storage";
import { contentRefusal } from "@nowly/shared/content-rules";
import { accountDiscordId } from "./submission-account";
import { assertCodeUnchanged } from "./submission-code-check";
import { SubmissionError } from "./submission-errors";
import type { AiCall } from "./submission.schemas";
import { checkCreatorImages, type CreatorImage, type CreatorImageKind } from "./submission-images";
import { removeCreatorImages, storedKeys, storeCreatorImages } from "./submission-storage";
import { toSummary, type SubmissionSummary } from "./submission-summary";

const SUBMISSION_ID_BYTES = 12;
const ISSUES_IN_MESSAGE = 3;

const imageName = (images: CreatorImage[], kind: CreatorImageKind): string | undefined => images.find((image) => image.kind === kind)?.fileName;

const asDraft = (definition: CreatorDefinition, images: CreatorImage[]): CreatorDraft =>
  normalizeDraft({
    ...definition,
    assets: {
      thumbnail: imageName(images, "thumbnail"),
      logo: imageName(images, "logo"),
      icon: imageName(images, "icon"),
      iconTransparent: true,
      thumbnailRightsConfirmed: true
    }
  });

const verifiedImages = async (assets: Record<CreatorImageKind, string>): Promise<CreatorImage[]> => {
  const check = await checkCreatorImages(assets);

  if (!check.ok) throw new SubmissionError("INVALID_IMAGE", `The ${check.kind} image is invalid (${check.reason}).`, {
    image: {
      kind: check.kind,
      reason: check.reason
    }
  });

  return check.images;
};

const assertNoOtherPending = async (db: Executor, slug: string, authorId: string, draftId: string): Promise<void> => {
  const pending = await db
    .select({
      authorId: presenceSubmission.authorId,
      draftId: presenceSubmission.draftId
    })
    .from(presenceSubmission)
    .where(and(eq(presenceSubmission.slug, slug), inArray(presenceSubmission.status, [...OPEN_STATUSES])));

  if (pending.some((row) => row.authorId !== authorId || row.draftId !== draftId)) {
    throw new SubmissionError("SUBMISSION_PENDING", "Another submission for this presence is already under review.");
  }
};

const assertEditable = (status: string | undefined): void => {
  if (status !== undefined && !isEditableSubmissionStatus(status)) throw new SubmissionError(
    "SUBMISSION_LOCKED",
    "This submission is under review and cannot be changed now."
  );
};

const publishedPresence = async (slug: string, baseRevision: number | undefined) => {
  const db = getDb();
  const [row] = await db.select().from(creatorPresence).where(eq(creatorPresence.slug, slug)).limit(1);

  if (!row) {
    const [catalogEntry] = await db.select({ slug: presence.slug }).from(presence).where(eq(presence.slug, slug)).limit(1);

    if (catalogEntry) throw new SubmissionError("NOT_CREATOR_PRESENCE", "This presence was not made with the creator and cannot be edited here.");
    if (baseRevision !== undefined) throw new SubmissionError("STALE_REVISION", "This presence is no longer published.");

    return null;
  }

  if (baseRevision === undefined) throw new SubmissionError("NAME_TAKEN", "A presence with this name already exists. Edit it from the library instead.");
  if (baseRevision !== row.revision) throw new SubmissionError(
    "STALE_REVISION",
    "This presence changed since you started. Open it again to edit the latest version."
  );

  const definition = parseCreatorDefinition(row.definition);

  if (!definition) throw new SubmissionError("NOT_CREATOR_PRESENCE", "The published definition cannot be edited anymore.");

  return { ...row, definition };
};

const officialDiscordApps = async (): Promise<Map<string, string>> => {
  const rows = await getDb()
    .select({
      slug: presence.slug,
      metadata: presence.metadata
    })
    .from(presence);

  return new Map(
    rows.flatMap((row) => {
      const id = (
        row.metadata as {
          discordAppId?: unknown;
        } | null
      )?.discordAppId;
      return typeof id === "string" ? [[id, row.slug] as const] : [];
    })
  );
};

const assertAllowedContent = async (definition: CreatorDefinition, updatedSlug: string | undefined): Promise<void> => {
  const [officialApps, adultHosts, maliciousHosts] = await Promise.all([
    officialDiscordApps(),
    getHostList("adult"),
    getHostList("malicious")
  ]);

  const check = { officialApps, adultHosts, maliciousHosts, updatedSlug };

  if (
    contentRefusal({
      ...check,
      discordAppId: definition.discordAppId,
      domains: []
    })
  ) throw new SubmissionError("DISCORD_APP_RESERVED", "This Discord application belongs to an official Nowly presence.");

  const refused = contentRefusal({
    ...check,
    domains: definition.domains
  });

  if (refused) throw new SubmissionError(refused, "This site cannot be sent for review.");
};

export const submitPresence = async (input: {
  userId: string;
  definition: unknown;
  translate: boolean;
  baseRevision?: number;
  test?: CreatorTestReport;
  aiCalls?: AiCall[];
  assets: Record<CreatorImageKind, string>;
}): Promise<SubmissionSummary> => {
  const db = getDb();
  const [author] = await db
    .select({
      name: user.name,
      discordId: user.discordId
    })
    .from(user)
    .where(eq(user.id, input.userId))
    .limit(1);

  const discordId = author ? await accountDiscordId(input.userId, author.discordId) : null;

  if (!author || !discordId) throw new SubmissionError("CREATOR_REQUIRED", "Link a Discord account to publish presences.");

  const parsed = parseCreatorDefinition(input.definition);

  if (!parsed) throw new SubmissionError("INVALID_DEFINITION", "The presence definition is invalid.", { problems: explainDefinition(input.definition) });

  const slug = presenceSlug(parsed.name);
  const base = await publishedPresence(slug, input.baseRevision);

  const definition: CreatorDefinition = {
    ...parsed,
    name: base?.definition.name ?? parsed.name,
    author: base?.definition.author ?? {
      name: author.name,
      discord: discordId
    }
  };

  await assertAllowedContent(definition, base ? slug : undefined);

  const images = await verifiedImages(input.assets);

  const draft = asDraft(definition, images);
  await assertNoOtherPending(db, slug, input.userId, definition.id);
  const issues = validateDraft(draft);

  if (issues.length) {
    throw new SubmissionError(
      "INVALID_DEFINITION",
      `The presence is not ready: ${issues
        .slice(0, ISSUES_IN_MESSAGE)
        .map((issue) => issue.code)
        .join(", ")}.`,
      { issues: issues.slice(0, 10) }
    );
  }

  const files = buildTextFiles(draft);
  const ownSubmission = and(eq(presenceSubmission.authorId, input.userId), eq(presenceSubmission.draftId, definition.id));
  const [current] = await db
    .select({
      id: presenceSubmission.id,
      revision: presenceSubmission.revision,
      status: presenceSubmission.status
    })
    .from(presenceSubmission)
    .where(ownSubmission)
    .limit(1);

  assertEditable(current?.status);

  if (!hasObjectStorage()) throw new SubmissionError("STORAGE_UNAVAILABLE", "Image storage is not configured.");

  if (base) await assertCodeUnchanged({
    name: base.definition.name,
    publishedCommit: base.publishedCommit
  });

  const id = current?.id ?? randomBytes(SUBMISSION_ID_BYTES).toString("hex");
  const revision = (current?.revision ?? 0) + 1;
  const assets = await storeCreatorImages(id, revision, images);

  const result = await db
    .transaction(async (tx) => {
      const now = new Date();
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`presence-submission:${slug}`}, 0))`);
      const [existing] = await tx.select().from(presenceSubmission).where(ownSubmission).for("update");

      if (existing?.revision !== current?.revision) throw new SubmissionError("STALE_REVISION", "This submission changed while it was being sent.");

      assertEditable(existing?.status);
      await assertNoOtherPending(tx, slug, input.userId, definition.id);

      const [latest] = await tx.select({ revision: creatorPresence.revision }).from(creatorPresence).where(eq(creatorPresence.slug, slug));

      if (latest?.revision !== base?.revision) throw new SubmissionError("STALE_REVISION", "This presence was published while it was being sent.");

      const [previous] = existing
        ? await tx
            .select({ definition: presenceSubmissionRevision.definition })
            .from(presenceSubmissionRevision)
            .where(eq(presenceSubmissionRevision.submissionId, existing.id))
            .orderBy(desc(presenceSubmissionRevision.number))
            .limit(1)
        : [];
      const before = previous ? parseCreatorDefinition(previous.definition) : (base?.definition ?? null);

      const [row] = existing
        ? await tx
            .update(presenceSubmission)
            .set({
              status: "submitted",
              revision,
              slug,
              translate: input.translate,
              kind: base ? "update" : "create",
              baseRevision: base?.revision ?? null,
              note: null,
              dismissedAt: null,
              updatedAt: now
            })
            .where(eq(presenceSubmission.id, existing.id))
            .returning()
        : await tx
            .insert(presenceSubmission)
            .values({
              id,
              draftId: definition.id,
              authorId: input.userId,
              kind: base ? "update" : "create",
              slug,
              baseRevision: base?.revision ?? null,
              status: "submitted",
              translate: input.translate
            })
            .returning();

      await tx.insert(presenceSubmissionRevision).values({
        id: randomUUID(),
        submissionId: id,
        number: revision,
        authorId: input.userId,
        definition,
        files,
        changes: diffDefinitions(before, definition),
        test: input.test ?? null,
        aiCalls: input.aiCalls ?? [],
        assets
      });
      await tx.insert(presenceSubmissionEvent).values({
        id: randomUUID(),
        submissionId: id,
        revision,
        type: existing ? "resubmitted" : "submitted",
        status: "submitted",
        actorId: input.userId
      });
      const notifications = await recordStaffNotifications(tx, {
        kind: "submission_submitted",
        targetId: id,
        subject: definition.name,
        actorName: author.name,
        details: {
          submissionKind: base ? "update" : "create",
          revision
        },
        excludeUserId: input.userId
      });
      return {
        summary: toSummary(row),
        notifications
      };
    })
    .catch(async (error: unknown) => {
      await removeCreatorImages(storedKeys(assets)).catch(() => undefined);
      throw error;
    });
  void sendPushNotifications(result.notifications).catch(() => undefined);
  return result.summary;
};

export const dismissSubmission = async (userId: string, id: string): Promise<void> => {
  const db = getDb();

  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ status: presenceSubmission.status })
      .from(presenceSubmission)
      .where(and(eq(presenceSubmission.id, id), eq(presenceSubmission.authorId, userId)))
      .for("update");

    if (!row) throw new SubmissionError("SUBMISSION_NOT_FOUND", "Submission not found.");
    if (row.status !== "rejected") throw new SubmissionError("INVALID_TRANSITION", "Only a refused submission can be removed.");

    await tx.update(presenceSubmission).set({ dismissedAt: new Date() }).where(eq(presenceSubmission.id, id));
  });
};

export const listOwnSubmissions = async (userId: string, ids: string[]): Promise<SubmissionSummary[]> => {
  if (!ids.length) return [];

  const rows = await getDb()
    .select()
    .from(presenceSubmission)
    .where(and(eq(presenceSubmission.authorId, userId), inArray(presenceSubmission.id, ids)));

  const reviews = rows.length
    ? await getDb()
        .selectDistinctOn([presenceSubmissionReview.submissionId], {
          id: presenceSubmissionReview.id,
          submissionId: presenceSubmissionReview.submissionId,
          verdict: presenceSubmissionReview.verdict,
          createdAt: presenceSubmissionReview.createdAt
        })
        .from(presenceSubmissionReview)
        .where(
          inArray(
            presenceSubmissionReview.submissionId,
            rows.map((row) => row.id)
          )
        )
        .orderBy(presenceSubmissionReview.submissionId, desc(presenceSubmissionReview.createdAt))
    : [];
  const lastReviews = new Map(reviews.map((entry) => [entry.submissionId, entry]));

  return rows.map((row) => {
    const last = lastReviews.get(row.id);
    return last
      ? {
          ...toSummary(row),
          lastReview: {
            id: last.id,
            verdict: last.verdict,
            createdAt: last.createdAt.toISOString()
          }
        }
      : toSummary(row);
  });
};