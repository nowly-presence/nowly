import { getDb } from "@/db/client";
import { githubInstallationClient, hasGithubApp } from "@/shared/github-app";
import { hasTranslator } from "@/shared/translation";
import { user } from "@nowly/database/schema/auth";
import { creatorPresence, presenceSubmission, presenceSubmissionEvent, presenceSubmissionRevision } from "@nowly/database/schema/creator";
import { buildTextFiles, normalizeDraft, parseCreatorDefinition, presenceFolder, validateDraft } from "@nowly/presence-creator";
import { and, asc, eq, isNotNull, isNull, lt, or } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { withContributors } from "./submission-contributors";
import { baseContributors, branchHead, commitOnBase, commitOnParent, deletedEntry, fileExists, listFolderFiles, createPullRequest, findReusablePullRequest, pullRequestBody, pushBranch, refreshPullRequest, textEntry, uploadBlob } from "./nolo-repository";
import { CREATOR_IMAGE_KINDS, IMAGE_SPECS } from "./submission-images";
import { accountDiscordId } from "./submission-account";
import { assertCodeUnchanged } from "./submission-code-check";
import { SubmissionError } from "./submission-errors";
import { readCreatorImage } from "./submission-storage";
import { translateDefinition } from "./submission-translation";

const MINUTE_MS = 60_000;
const PR_LEASE_MS = 10 * MINUTE_MS;
const PENDING_BATCH = 10;
const SHORT_ID_LENGTH = 8;
const ERROR_MAX_LENGTH = 300;

export type PullRequestOutcome = "opened" | "collision" | "skipped" | "failed";

const AssetsSchema = z.object({
  thumbnail: z.string(),
  logo: z.string(),
  icon: z.string()
});

const pending = (now: Date) =>
  and(
    or(eq(presenceSubmission.status, "in_progress"), and(eq(presenceSubmission.status, "submitted"), isNotNull(presenceSubmission.prNumber))),
    or(isNull(presenceSubmission.prRevision), lt(presenceSubmission.prRevision, presenceSubmission.revision)),
    or(isNull(presenceSubmission.prClaimedAt), lt(presenceSubmission.prClaimedAt, new Date(now.getTime() - PR_LEASE_MS)))
  );

const claim = async (id: string) => {
  const now = new Date();
  const [row] = await getDb()
    .update(presenceSubmission)
    .set({ prClaimedAt: now })
    .where(and(eq(presenceSubmission.id, id), pending(now)))
    .returning();
  return row ?? null;
};

const recordEvent = async (submissionId: string, revision: number, type: string, status: string, details: Record<string, unknown>) => {
  await getDb().insert(presenceSubmissionEvent).values({
    id: randomUUID(),
    submissionId,
    revision,
    type,
    status,
    actorId: null,
    details
  });
};

const sendBack = async (row: typeof presenceSubmission.$inferSelect, note: string, event: string, folder: string): Promise<PullRequestOutcome> => {
  await getDb()
    .update(presenceSubmission)
    .set({
      status: "changes_requested",
      note,
      prClaimedAt: null,
      prError: null,
      updatedAt: new Date()
    })
    .where(eq(presenceSubmission.id, row.id));
  await recordEvent(row.id, row.revision, event, "changes_requested", { folder });
  return "collision";
};

const markCollision = (row: typeof presenceSubmission.$inferSelect, folder: string) =>
  sendBack(row, `A presence named "${folder.split("/").at(-1)}" already exists in the repository. Pick another name.`, "pr.collision", folder);

const codeChangeSinceBase = async (slug: string): Promise<string | null> => {
  const [published] = await getDb()
    .select({
      publishedCommit: creatorPresence.publishedCommit,
      definition: creatorPresence.definition
    })
    .from(creatorPresence)
    .where(eq(creatorPresence.slug, slug))
    .limit(1);

  const name = parseCreatorDefinition(published?.definition ?? null)?.name;

  if (!published || !name) return "This presence is no longer published by the creator.";

  try {
    await assertCodeUnchanged({
      name,
      publishedCommit: published.publishedCommit
    });
    return null;
  } catch (error) {
    if (!(error instanceof SubmissionError)) throw error;
    if (error.code === "CODE_CHANGED") return error.detail;

    throw new Error(error.detail);
  }
};

const buildPullRequest = async (row: typeof presenceSubmission.$inferSelect): Promise<PullRequestOutcome> => {
  const db = getDb();
  const [revision] = await db
    .select()
    .from(presenceSubmissionRevision)
    .where(and(eq(presenceSubmissionRevision.submissionId, row.id), eq(presenceSubmissionRevision.number, row.revision)))
    .limit(1);

  const definition = parseCreatorDefinition(revision?.definition ?? null);
  const assets = AssetsSchema.safeParse(revision?.assets);

  if (!revision || !definition || !assets.success) throw new Error("The revision has no valid definition or images.");
  if (row.translate && !hasTranslator()) throw new Error("Automatic translation is not configured.");

  const prepared = row.translate
    ? await translateDefinition(definition, {
        source: "presence-submission",
        id: row.id,
        name: definition.name
      })
    : definition;

  const draft = normalizeDraft({
    ...prepared,
    assets: {
      thumbnail: assets.data.thumbnail,
      logo: assets.data.logo,
      icon: assets.data.icon,
      iconTransparent: true,
      thumbnailRightsConfirmed: true
    }
  });
  const issues = validateDraft(draft);

  if (issues.length) throw new Error(`The definition is not valid anymore: ${issues.map((issue) => issue.code).join(", ")}.`);

  const [author] = await db
    .select({
      name: user.name,
      discordId: user.discordId
    })
    .from(user)
    .where(eq(user.id, row.authorId))
    .limit(1);

  const folder = presenceFolder(draft.name);
  const changed = row.kind === "update" ? await codeChangeSinceBase(row.slug) : null;

  if (changed) return sendBack(row, changed, "pr.code_changed", folder);

  const github = await githubInstallationClient();

  if (row.kind === "create" && (await fileExists(github, `${folder}/metadata.json`))) return markCollision(row, folder);

  const submitter = {
    name: author?.name ?? draft.author.name,
    discordId: await accountDiscordId(row.authorId, author?.discordId ?? null)
  };
  const proposedByOther = row.kind === "update" && Boolean(draft.author.discord) && draft.author.discord !== submitter.discordId;
  const proposer = proposedByOther ? { name: submitter.name, ...(submitter.discordId ? { discord: submitter.discordId } : {}) } : null;
  const existing = row.kind === "update" ? await baseContributors(github, folder) : [];
  const files = buildTextFiles(draft).map((file) =>
    file.path.endsWith("/metadata.json") ? { ...file, content: withContributors(file.content, existing, proposer) } : file
  );

  const images = await Promise.all(
    CREATOR_IMAGE_KINDS.map(async (kind) => uploadBlob(github, `${folder}/assets/${IMAGE_SPECS[kind].fileName}`, await readCreatorImage(assets.data[kind])))
  );

  const generated = new Set(files.map((file) => file.path));
  const branch = `creator/${row.slug}-${row.id.slice(0, SHORT_ID_LENGTH)}`;
  const head = await branchHead(github, branch);
  const removed = (await listFolderFiles(github, `${folder}/locales`, head ? branch : undefined)).filter((path) => !generated.has(path));

  const message = `feat(${row.slug}): ${row.kind === "create" ? "add" : "update"} ${draft.name} from the creator`;
  const entries = [...files.map((file) => textEntry(file.path, file.content)), ...images, ...removed.map(deletedEntry)];
  const commitSha = head ? await commitOnParent(github, head, entries, message) : await commitOnBase(github, entries, message);

  const reusable = await findReusablePullRequest(github, branch);
  await pushBranch(github, branch, commitSha, head !== null);

  const content = {
    title: message,
    body: pullRequestBody({
      submissionId: row.id,
      definition: draft,
      author: proposedByOther ? { name: draft.author.name, discordId: draft.author.discord ?? null } : submitter,
      proposer: proposedByOther ? submitter : undefined
    })
  };

  if (reusable) await refreshPullRequest(github, reusable.number, content);

  const pull = reusable ?? (await createPullRequest(github, { branch, ...content }));
  await db
    .update(presenceSubmission)
    .set({
      prNumber: pull.number,
      prUrl: pull.html_url,
      prRevision: row.revision,
      prClaimedAt: null,
      prError: null,
      updatedAt: new Date()
    })
    .where(eq(presenceSubmission.id, row.id));
  await recordEvent(row.id, row.revision, "pr.opened", row.status, {
    pr: pull.number,
    url: pull.html_url,
    commit: commitSha
  });
  return "opened";
};

export const openSubmissionPullRequest = async (submissionId: string): Promise<PullRequestOutcome> => {
  if (!hasGithubApp()) {
    await getDb()
      .update(presenceSubmission)
      .set({ prError: "The Nolo GitHub App is not configured on this API (NOLO_APP_ID, NOLO_PRIVATE_KEY, NOLO_INSTALLATION_ID)." })
      .where(and(eq(presenceSubmission.id, submissionId), eq(presenceSubmission.status, "in_progress")));
    return "skipped";
  }

  const row = await claim(submissionId);

  if (!row) return "skipped";

  return buildPullRequest(row).catch(async (error: unknown): Promise<PullRequestOutcome> => {
    const message = (error instanceof Error ? error.message : "Unknown error").slice(0, ERROR_MAX_LENGTH);
    await getDb()
      .update(presenceSubmission)
      .set({
        prClaimedAt: null,
        prError: message
      })
      .where(eq(presenceSubmission.id, submissionId));
    return "failed";
  });
};

export const openPendingPullRequests = async (): Promise<Record<PullRequestOutcome, number>> => {
  const counts: Record<PullRequestOutcome, number> = {
    opened: 0,
    collision: 0,
    skipped: 0,
    failed: 0
  };

  if (!hasGithubApp()) return counts;

  const rows = await getDb()
    .select({ id: presenceSubmission.id })
    .from(presenceSubmission)
    .where(pending(new Date()))
    .orderBy(asc(presenceSubmission.updatedAt))
    .limit(PENDING_BATCH);

  for (const row of rows) counts[await openSubmissionPullRequest(row.id)] += 1;

  return counts;
};