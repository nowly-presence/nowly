import { getDb } from "@/db/client";
import { latestPresenceAnnouncement } from "@/features/presence/announcement/queue";
import { user } from "@nowly/database/schema/auth";
import { creatorPresence, presenceSubmission, presenceSubmissionEvent, presenceSubmissionReview, presenceSubmissionRevision } from "@nowly/database/schema/creator";
import { and, asc, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { buildTextFiles, normalizeDraft, parseCreatorDefinition } from "@nowly/presence-creator";
import { QUEUE_FILTERS, queueStatuses, type QueueFilter } from "@nowly/presence-creator/creator-submission-policy";
import { accountDiscordId } from "./submission-account";
import { toSummary } from "./submission-summary";
import { assetUrls, removeCreatorImages, storedKeys } from "./submission-storage";

const QUEUE_LIMIT = 100;
const CREATIONS_LIMIT = 100;

const names = async (ids: Array<string | null>): Promise<Map<string, string>> => {
  const known = [...new Set(ids.filter((id): id is string => Boolean(id)))];

  if (!known.length) return new Map();

  const rows = await getDb()
    .select({
      id: user.id,
      name: user.name
    })
    .from(user)
    .where(inArray(user.id, known));
  return new Map(rows.map((row) => [row.id, row.name]));
};

const currentFiles = (definition: unknown, stored: unknown) => {
  const parsed = parseCreatorDefinition(definition);

  if (!parsed) return stored;

  return buildTextFiles(
    normalizeDraft({
      ...parsed,
      assets: { thumbnailRightsConfirmed: true }
    })
  );
};

const definitionName = (definition: unknown): string | null => {
  if (!definition || typeof definition !== "object" || !("name" in definition)) return null;

  return typeof definition.name === "string" ? definition.name : null;
};

const latestNames = async (ids: string[]): Promise<Map<string, string>> => {
  if (!ids.length) return new Map();

  const rows = await getDb()
    .select({
      submissionId: presenceSubmissionRevision.submissionId,
      definition: presenceSubmissionRevision.definition
    })
    .from(presenceSubmissionRevision)
    .where(inArray(presenceSubmissionRevision.submissionId, ids))
    .orderBy(asc(presenceSubmissionRevision.number));

  const found = new Map<string, string>();

  for (const row of rows) {
    const name = definitionName(row.definition);

    if (name) found.set(row.submissionId, name);
  }

  return found;
};

const latestAssets = async (ids: string[]): Promise<Map<string, ReturnType<typeof assetUrls>>> => {
  if (!ids.length) return new Map();

  const rows = await getDb()
    .select({
      submissionId: presenceSubmissionRevision.submissionId,
      assets: presenceSubmissionRevision.assets
    })
    .from(presenceSubmissionRevision)
    .where(inArray(presenceSubmissionRevision.submissionId, ids))
    .orderBy(asc(presenceSubmissionRevision.number));

  const found = new Map<string, ReturnType<typeof assetUrls>>();

  for (const row of rows) found.set(row.submissionId, assetUrls(row.assets));

  return found;
};

const person = (id: string | null, byId: Map<string, string>) => (id ? { id, name: byId.get(id) ?? null } : null);

const originalAuthor = async (kind: string, definition: unknown, submitterId: string): Promise<string | null> => {
  const parsed = kind === "update" ? parseCreatorDefinition(definition) : null;

  if (!parsed?.author.discord) return null;

  const [submitter] = await getDb().select({ discordId: user.discordId }).from(user).where(eq(user.id, submitterId)).limit(1);

  const discordId = await accountDiscordId(submitterId, submitter?.discordId ?? null);
  return parsed.author.discord === discordId ? null : parsed.author.name;
};

export const getSubmissionAuthorId = async (id: string): Promise<string | null> => {
  const [row] = await getDb().select({ authorId: presenceSubmission.authorId }).from(presenceSubmission).where(eq(presenceSubmission.id, id)).limit(1);
  return row?.authorId ?? null;
};

export const getSubmissionDetail = async (id: string) => {
  const db = getDb();
  const [row] = await db.select().from(presenceSubmission).where(eq(presenceSubmission.id, id)).limit(1);

  if (!row) return null;

  const [revisions, reviews, events, announcement] = await Promise.all([
    db.select().from(presenceSubmissionRevision).where(eq(presenceSubmissionRevision.submissionId, id)).orderBy(asc(presenceSubmissionRevision.number)),
    db.select().from(presenceSubmissionReview).where(eq(presenceSubmissionReview.submissionId, id)).orderBy(asc(presenceSubmissionReview.createdAt)),
    db.select().from(presenceSubmissionEvent).where(eq(presenceSubmissionEvent.submissionId, id)).orderBy(asc(presenceSubmissionEvent.createdAt)),
    latestPresenceAnnouncement(row.slug)
  ]);

  const byId = await names([
    row.authorId,
    ...revisions.map((item) => item.authorId),
    ...reviews.map((item) => item.reviewerId),
    ...events.map((item) => item.actorId)
  ]);

  const latest = revisions.at(-1);

  return {
    ...toSummary(row),
    kind: row.kind,
    slug: row.slug,
    baseRevision: row.baseRevision,
    translate: row.translate,
    name: definitionName(latest?.definition) ?? row.slug,
    author: person(row.authorId, byId),
    originalAuthor: await originalAuthor(row.kind, latest?.definition, row.authorId),
    createdAt: row.createdAt.toISOString(),
    definition: latest?.definition ?? null,
    files: currentFiles(latest?.definition, latest?.files ?? []),
    assets: assetUrls(latest?.assets),
    pullRequest: {
      number: row.prNumber,
      url: row.prUrl,
      revision: row.prRevision,
      error: row.prError
    },
    announcement: row.status === "in_progress" || row.status === "published" ? announcement : null,
    revisions: revisions.map((item) => ({
      number: item.number,
      author: person(item.authorId, byId),
      changes: item.changes,
      test: item.test,
      createdAt: item.createdAt.toISOString()
    })),
    reviews: reviews.map((item) => ({
      id: item.id,
      revision: item.revision,
      reviewer: person(item.reviewerId, byId),
      verdict: item.verdict,
      message: item.message,
      comments: item.comments,
      definition: item.definition,
      createdAt: item.createdAt.toISOString()
    })),
    history: events.map((item) => ({
      type: item.type,
      status: item.status,
      revision: item.revision,
      actor: person(item.actorId, byId),
      note: item.note,
      details: item.details,
      createdAt: item.createdAt.toISOString()
    }))
  };
};

export const countReviewQueue = async (): Promise<Record<string, number>> => {
  const rows = await getDb()
    .select({
      status: presenceSubmission.status,
      total: count()
    })
    .from(presenceSubmission)
    .groupBy(presenceSubmission.status);

  const byStatus = new Map(rows.map((row) => [row.status, row.total]));
  const total = rows.reduce((sum, row) => sum + row.total, 0);

  return Object.fromEntries(
    QUEUE_FILTERS.map((filter) => {
      const statuses = queueStatuses(filter);
      return [filter, statuses?.reduce((sum, status) => sum + (byStatus.get(status) ?? 0), 0) ?? total];
    })
  );
};

export const listReviewQueue = async (filter: QueueFilter = "pending") => {
  const statuses = queueStatuses(filter);
  const rows = await getDb()
    .select()
    .from(presenceSubmission)
    .where(statuses ? inArray(presenceSubmission.status, statuses) : undefined)
    .orderBy(filter === "pending" ? asc(presenceSubmission.updatedAt) : desc(presenceSubmission.updatedAt))
    .limit(QUEUE_LIMIT);

  const [byId, titles, assets] = await Promise.all([
    names(rows.map((row) => row.authorId)),
    latestNames(rows.map((row) => row.id)),
    latestAssets(rows.map((row) => row.id))
  ]);
  return rows.map((row) => ({
    ...toSummary(row),
    kind: row.kind,
    slug: row.slug,
    name: titles.get(row.id) ?? row.slug,
    author: person(row.authorId, byId),
    assets: assets.get(row.id) ?? {}
  }));
};

export const listOwnCreations = async (userId: string) => {
  const rows = await getDb()
    .select()
    .from(presenceSubmission)
    .where(and(eq(presenceSubmission.authorId, userId), isNull(presenceSubmission.dismissedAt)))
    .orderBy(desc(presenceSubmission.updatedAt))
    .limit(CREATIONS_LIMIT);

  const titles = await latestNames(rows.map((row) => row.id));
  return rows.map((row) => ({
    ...toSummary(row),
    kind: row.kind,
    slug: row.slug,
    name: titles.get(row.id) ?? row.slug,
    createdAt: row.createdAt.toISOString()
  }));
};

export const listOwnPublishedCreations = async (userId: string) =>
  (await listOwnCreations(userId)).filter((item) => item.kind === "create" && item.status === "published").map(({ slug, name }) => ({ slug, name }));

export const exportAuthoredSubmissions = async (userId: string) => {
  const db = getDb();
  const rows = await db.select().from(presenceSubmission).where(eq(presenceSubmission.authorId, userId)).orderBy(desc(presenceSubmission.createdAt));

  const calls = rows.length
    ? await db
        .select({
          submissionId: presenceSubmissionRevision.submissionId,
          revision: presenceSubmissionRevision.number,
          aiCalls: presenceSubmissionRevision.aiCalls
        })
        .from(presenceSubmissionRevision)
        .where(
          inArray(
            presenceSubmissionRevision.submissionId,
            rows.map((row) => row.id)
          )
        )
        .orderBy(asc(presenceSubmissionRevision.number))
    : [];

  return Promise.all(
    rows.map(async (row) => ({
      ...(await getSubmissionDetail(row.id)),
      aiHistory: calls
        .filter((entry) => entry.submissionId === row.id && Array.isArray(entry.aiCalls) && entry.aiCalls.length > 0)
        .map((entry) => ({
          revision: entry.revision,
          calls: entry.aiCalls
        }))
    }))
  );
};

export const eraseAuthoredSubmissionImages = async (userId: string): Promise<void> => {
  const rows = await getDb()
    .select({ assets: presenceSubmissionRevision.assets })
    .from(presenceSubmissionRevision)
    .innerJoin(presenceSubmission, eq(presenceSubmission.id, presenceSubmissionRevision.submissionId))
    .where(eq(presenceSubmission.authorId, userId));
  await removeCreatorImages(rows.flatMap((row) => storedKeys(row.assets)));
};

export const getCreatorPresence = async (slug: string) => {
  const [row] = await getDb().select().from(creatorPresence).where(eq(creatorPresence.slug, slug)).limit(1);

  if (!row) return null;

  return {
    presence: {
      slug: row.slug,
      revision: row.revision,
      definition: row.definition,
      publishedAt: row.publishedAt.toISOString(),
      updatedAt: row.updatedAt.toISOString()
    },
    code: {
      name: definitionName(row.definition) ?? row.slug,
      publishedCommit: row.publishedCommit
    }
  };
};