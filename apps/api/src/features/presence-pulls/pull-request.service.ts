import { getDb } from "@/db/client";
import { recordAdminAction } from "@/features/admin/audit.service";
import { GithubError, githubInstallationClient, hasGithubApp, type GithubClient } from "@/shared/github-app";
import { writePullComment } from "./comment-writer";
import { presenceSubmission } from "@nowly/database/schema/creator";
import { presenceSlug } from "@nowly/presence-creator";
import { serverEnv } from "@nowly/env/server";
import { isNotNull } from "drizzle-orm";
import { z } from "zod";

const PR_FILES_PAGE = 100;
const PR_FILES_MAX = 100;
const METADATA_FILE = /^(src\/[^/]+\/([^/]+))\/metadata\.json$/;
const HTTP_NOT_FOUND = 404;

export type PullVerdict = "comment" | "request_changes" | "approve" | "reject";

export type PullRequestErrorCode = "INVALID_REVIEW" | "PULL_NOT_FOUND" | "PULL_NOT_OPEN" | "STALE_PULL" | "REPOSITORY_UNAVAILABLE";

const STATUS_BY_CODE: Record<PullRequestErrorCode, 404 | 409 | 422 | 503> = {
  INVALID_REVIEW: 422,
  PULL_NOT_FOUND: 404,
  PULL_NOT_OPEN: 409,
  STALE_PULL: 409,
  REPOSITORY_UNAVAILABLE: 503
};

export class PullRequestError extends Error {
  readonly code: PullRequestErrorCode;
  readonly status: 404 | 409 | 422 | 503;
  readonly detail: string;

  constructor(code: PullRequestErrorCode, detail: string) {
    super(code);
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.detail = detail;
  }
}

const UserSchema = z.object({
  login: z.string(),
  avatar_url: z.string().url().nullish()
});

const PullSchema = z.object({
  number: z.number().int(),
  title: z.string(),
  body: z.string().nullish(),
  state: z.string(),
  draft: z.boolean().nullish(),
  merged_at: z.string().nullish(),
  html_url: z.string().url(),
  created_at: z.string(),
  updated_at: z.string(),
  additions: z.number().int().nullish(),
  deletions: z.number().int().nullish(),
  changed_files: z.number().int().nullish(),
  user: UserSchema.nullish(),
  labels: z.array(z.object({ name: z.string() })).nullish(),
  head: z.object({
    sha: z.string(),
    ref: z.string(),
    repo: z.object({ full_name: z.string() }).nullish()
  }),
  base: z.object({ ref: z.string() })
});

const PullListSchema = z.array(PullSchema);

const FileSchema = z.object({
  filename: z.string(),
  previous_filename: z.string().nullish(),
  status: z.string(),
  additions: z.number().int().default(0),
  deletions: z.number().int().default(0),
  patch: z.string().nullish()
});

const FileListSchema = z.array(FileSchema);

const CommitSchema = z.object({
  sha: z.string(),
  html_url: z.string().url(),
  commit: z.object({
    message: z.string(),
    author: z
      .object({
        name: z.string().nullish(),
        date: z.string().nullish()
      })
      .nullish()
  }),
  author: UserSchema.nullish()
});

const CommitListSchema = z.array(CommitSchema);

const CommentSchema = z.object({
  id: z.union([
    z.number().int(),
    z.string()
  ]),
  user: UserSchema.nullish(),
  body: z.string().nullish(),
  created_at: z.string(),
  html_url: z.string().url().nullish()
});

const CommentListSchema = z.array(CommentSchema);

const ReviewSchema = z.object({
  id: z.number().int(),
  user: UserSchema.nullish(),
  body: z.string().nullish(),
  state: z.string(),
  submitted_at: z.string().nullish(),
  html_url: z.string().url().nullish()
});

const ReviewListSchema = z.array(ReviewSchema);

const ContentSchema = z.object({
  content: z.string(),
  encoding: z.string()
});

const repoPath = (path: string): string => `/repos/${serverEnv.NOLO_REPOSITORY}${path}`;

const encodePath = (path: string): string => path.split("/").map(encodeURIComponent).join("/");

const mapError = (error: unknown): never => {
  if (error instanceof PullRequestError) throw error;

  if (error instanceof GithubError) {
    if (error.status === HTTP_NOT_FOUND) throw new PullRequestError("PULL_NOT_FOUND", "This pull request does not exist.");

    throw new PullRequestError("REPOSITORY_UNAVAILABLE", "The presences repository cannot be reached right now.");
  }

  throw error;
};

const github = async (): Promise<GithubClient> => {
  if (!hasGithubApp()) throw new PullRequestError("REPOSITORY_UNAVAILABLE", "The Nolo GitHub App is not configured on this API.");

  return githubInstallationClient().catch(mapError);
};

const pullState = (pull: z.infer<typeof PullSchema>): "open" | "draft" | "closed" | "merged" => {
  if (pull.merged_at) return "merged";
  if (pull.state !== "open") return "closed";

  return pull.draft ? "draft" : "open";
};

type PullFile = z.infer<typeof FileSchema>;

const normalizeFileStatus = (status: string): "added" | "modified" | "removed" | "renamed" => {
  if (status === "added") return "added";
  if (status === "removed") return "removed";
  if (status === "renamed") return "renamed";

  return "modified";
};

const filesOf = async (client: GithubClient, number: number): Promise<PullFile[]> => {
  const files: PullFile[] = [];

  for (let page = 1; page <= PR_FILES_MAX; page += 1) {
    const batch = FileListSchema.parse(await client("GET", repoPath(`/pulls/${number}/files?per_page=${PR_FILES_PAGE}&page=${page}`)));

    files.push(...batch);

    if (batch.length < PR_FILES_PAGE) break;
  }

  return files;
};

const localized = (value: unknown): string | null => {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (!value || typeof value !== "object") return null;

  const map = value as Record<string, unknown>;
  const preferred = map["en-US"] ?? Object.values(map)[0];
  return typeof preferred === "string" && preferred.trim() ? preferred.trim() : null;
};

const rawAsset = (folder: string, sha: string, file: string): string =>
  `https://raw.githubusercontent.com/${serverEnv.NOLO_REPOSITORY}/${encodeURIComponent(sha)}/${encodePath(`${folder}/assets/${file}`)}`;

const presenceOf = async (client: GithubClient, files: PullFile[], headSha: string) => {
  const match = files
    .filter((file) => file.status !== "removed")
    .map((file) => METADATA_FILE.exec(file.filename))
    .find((found) => found !== null);

  if (!match) return null;

  const folder = match[1];

  try {
    const content = ContentSchema.parse(await client("GET", repoPath(`/contents/${encodePath(`${folder}/metadata.json`)}?ref=${encodeURIComponent(headSha)}`)));

    if (content.encoding !== "base64") return null;

    const metadata = JSON.parse(Buffer.from(content.content.replace(/\s/g, ""), "base64").toString("utf8")) as Record<string, unknown>;
    const name = typeof metadata.name === "string" && metadata.name.trim() ? metadata.name.trim() : (match[2] ?? folder);

    let slug = name.toLowerCase();

    try {
      slug = presenceSlug(name);
    } catch {
      slug = name.toLowerCase();
    }

    const author = metadata.author && typeof metadata.author === "object" ? (metadata.author as Record<string, unknown>) : null;
    const url = metadata.url ?? metadata.domains;
    const domains = Array.isArray(url) ? url.filter((item): item is string => typeof item === "string").slice(0, 20) : [];

    return {
      name,
      slug,
      folder,
      description: localized(metadata.description),
      longDescription: localized(metadata.longDescription),
      category: typeof metadata.category === "string" ? metadata.category : null,
      color: typeof metadata.color === "string" ? metadata.color : null,
      domains,
      authorName: author && typeof author.name === "string" ? author.name : null,
      authorGithub: author && typeof author.github === "string" ? author.github : null,
      assets: {
        thumbnail: rawAsset(folder, headSha, "thumbnail.jpg"),
        logo: rawAsset(folder, headSha, "logo.png"),
        icon: rawAsset(folder, headSha, "icon.png")
      }
    };
  } catch {
    return null;
  }
};

const linkedPullNumbers = async (): Promise<Set<number>> => {
  const rows = await getDb().select({ prNumber: presenceSubmission.prNumber }).from(presenceSubmission).where(isNotNull(presenceSubmission.prNumber));

  return new Set(rows.flatMap((row) => (row.prNumber === null ? [] : [row.prNumber])));
};

const pullSummary = (pull: z.infer<typeof PullSchema>) => ({
  number: pull.number,
  title: pull.title,
  url: pull.html_url,
  state: pullState(pull),
  author: pull.user ? { login: pull.user.login, avatarUrl: pull.user.avatar_url ?? null } : null,
  labels: (pull.labels ?? []).map((label) => label.name),
  createdAt: pull.created_at,
  updatedAt: pull.updated_at
});

export const listOpenPulls = async () => {
  const [client, linked] = await Promise.all([
    github(),
    linkedPullNumbers()
  ]);

  try {
    const pulls = PullListSchema.parse(await client("GET", repoPath(`/pulls?state=open&per_page=100&sort=updated&direction=desc`)));

    return pulls.filter((pull) => !linked.has(pull.number)).map(pullSummary);
  } catch (error) {
    return mapError(error);
  }
};

export const getPullDetail = async (number: number) => {
  const client = await github();

  try {
    const pull = PullSchema.parse(await client("GET", repoPath(`/pulls/${number}`)));
    const [files, commits, comments, reviews] = await Promise.all([
      filesOf(client, number),
      client("GET", repoPath(`/pulls/${number}/commits?per_page=100`)).then((body) => CommitListSchema.parse(body)),
      client("GET", repoPath(`/issues/${number}/comments?per_page=100`)).then((body) => CommentListSchema.parse(body)),
      client("GET", repoPath(`/pulls/${number}/reviews?per_page=100`)).then((body) => ReviewListSchema.parse(body))
    ]);

    const presence = await presenceOf(client, files, pull.head.sha);

    const thread = [
      ...comments.map((comment) => ({
        id: `comment-${comment.id}`,
        kind: "comment" as const,
        state: null,
        author: comment.user ? { login: comment.user.login, avatarUrl: comment.user.avatar_url ?? null } : null,
        body: comment.body ?? "",
        url: comment.html_url ?? null,
        createdAt: comment.created_at
      })),
      ...reviews.flatMap((review) =>
        (review.body ?? "").trim()
          ? [
              {
                id: `review-${review.id}`,
                kind: "review" as const,
                state: review.state,
                author: review.user ? { login: review.user.login, avatarUrl: review.user.avatar_url ?? null } : null,
                body: review.body ?? "",
                url: review.html_url ?? null,
                createdAt: review.submitted_at ?? pull.created_at
              }
            ]
          : []
      )
    ].sort((left, right) => left.createdAt.localeCompare(right.createdAt));

    return {
      ...pullSummary(pull),
      body: pull.body ?? "",
      headSha: pull.head.sha,
      headRef: pull.head.ref,
      headRepo: pull.head.repo?.full_name ?? null,
      baseRef: pull.base.ref,
      additions: pull.additions ?? null,
      deletions: pull.deletions ?? null,
      changedFiles: pull.changed_files ?? files.length,
      presence,
      files: files.map((file) => ({
        path: file.filename,
        previousPath: file.previous_filename ?? null,
        status: normalizeFileStatus(file.status),
        additions: file.additions,
        deletions: file.deletions,
        patch: file.patch ?? null
      })),
      commits: commits.map((commit) => ({
        sha: commit.sha,
        shortSha: commit.sha.slice(0, 7),
        url: commit.html_url,
        message: commit.commit.message,
        authorName: commit.commit.author?.name ?? commit.author?.login ?? null,
        authorLogin: commit.author?.login ?? null,
        avatarUrl: commit.author?.avatar_url ?? null,
        date: commit.commit.author?.date ?? null
      })),
      thread
    };
  } catch (error) {
    return mapError(error);
  }
};

const REVIEW_BODY_REQUIRED: readonly PullVerdict[] = ["comment", "request_changes"];

export const requireReviewMessage = (verdict: PullVerdict, message: string): void => {
  if (REVIEW_BODY_REQUIRED.includes(verdict) && !message.trim()) {
    throw new PullRequestError("INVALID_REVIEW", "A message is required for this review.");
  }
};

export const submitPullReview = async (input: {
  number: number;
  verdict: PullVerdict;
  comment: string;
  headSha: string;
  reviewerId: string;
}) => {
  const comment = input.comment.trim();

  requireReviewMessage(input.verdict, comment);

  const client = await github();

  try {
    const pull = PullSchema.parse(await client("GET", repoPath(`/pulls/${input.number}`)));

    if (pull.state !== "open") throw new PullRequestError("PULL_NOT_OPEN", "This pull request is not open anymore.");
    if (pull.head.sha !== input.headSha) throw new PullRequestError("STALE_PULL", "The pull request was updated since you opened it. Reload before reviewing.");

    if (input.verdict === "comment") {
      await client("POST", repoPath(`/issues/${input.number}/comments`), { body: comment });
    } else if (input.verdict === "request_changes") {
      await client("POST", repoPath(`/pulls/${input.number}/reviews`), {
        event: "REQUEST_CHANGES",
        body: comment,
        commit_id: input.headSha
      });
    } else if (input.verdict === "approve") {
      await client("POST", repoPath(`/pulls/${input.number}/reviews`), {
        event: "APPROVE",
        ...(comment ? { body: comment } : {}),
        commit_id: input.headSha
      });
    } else {
      if (comment) await client("POST", repoPath(`/issues/${input.number}/comments`), { body: comment });
      await client("PATCH", repoPath(`/pulls/${input.number}`), { state: "closed" });
    }

    await getDb().transaction(async (tx) => {
      await recordAdminAction(
        tx,
        {
          kind: "user",
          userId: input.reviewerId
        },
        {
          action: "presence-pull.review",
          targetType: "presence-pull",
          targetId: String(input.number),
          details: {
            verdict: input.verdict,
            headSha: input.headSha,
            commented: comment.length > 0
          }
        }
      );
    });

    return {
      ok: true,
      verdict: input.verdict,
      state: input.verdict === "reject" ? "closed" : pullState(pull)
    };
  } catch (error) {
    return mapError(error);
  }
};

export const reviewPreview = async (input: {
  verdict: PullVerdict;
  message: string;
}) => {
  requireReviewMessage(input.verdict, input.message);

  return writePullComment({
    verdict: input.verdict,
    message: input.message.trim()
  });
};