import type { CreatorTestReport } from "@nowly/presence-creator/creator-types";
import { apiFetch as request, isRecord } from "@/lib/api-client";
import type { QueueFilter, ReviewVerdict } from "@nowly/presence-creator/creator-submission-policy";
import type { CreatorCondition, CreatorVariable, SubmissionStatus } from "@nowly/presence-creator/creator-types";

export type { QueueFilter, ReviewVerdict, SubmissionStatus };

export type LocalizedText = Partial<Record<string, string>>;

export type SubmissionPage = {
  id: string;
  name: string;
  match: {
    mode: string;
    path: string;
    extraPaths?: string[];
  };
  activityType: string;
  details: LocalizedText;
  state: LocalizedText;
  timestamps: string;
  variables?: CreatorVariable[];
  conditions?: CreatorCondition[];
  buttons?: Array<{
    id?: string;
    label: LocalizedText;
  }>;
  button?: {
    enabled: boolean;
    label: LocalizedText;
  };
};

export type SubmissionDefinition = {
  name: string;
  domains: string[];
  color: string;
  category: string;
  baseLocale: string;
  translationMode: string;
  locales: string[];
  description: LocalizedText;
  longDescription: LocalizedText;
  features: LocalizedText[];
  pages: SubmissionPage[];
  discordAppId?: string;
  author: {
    name: string;
    github?: string;
    discord?: string;
  };
};

export type SubmissionFieldChange = {
  field: string;
  page?: string;
  kind: "added" | "removed" | "changed";
};

export type SubmissionPerson = {
  id: string;
  name: string | null;
} | null;

export type SubmissionListItem = {
  id: string;
  name: string;
  slug: string;
  kind: string;
  status: SubmissionStatus;
  revision: number;
  updatedAt: string;
  prUrl?: string;
};

export type QueueItem = SubmissionListItem & {
  author: SubmissionPerson;
  assets: SubmissionAssets;
};

export type FieldComment = {
  field: string;
  page?: string;
  message: string;
};

export type SubmissionReview = {
  id: string;
  revision: number;
  reviewer: SubmissionPerson;
  verdict: ReviewVerdict;
  message: string;
  comments: FieldComment[];
  createdAt: string;
};

export type SubmissionRevisionSummary = {
  number: number;
  author: SubmissionPerson;
  changes: SubmissionFieldChange[];
  test?: CreatorTestReport | null;
  createdAt: string;
};

export type SubmissionHistoryEntry = {
  type: string;
  status: string | null;
  revision: number | null;
  actor: SubmissionPerson;
  note: string | null;
  createdAt: string;
};

export type SubmissionFile = {
  path: string;
  content: string;
};

export type SubmissionAssets = Partial<Record<"thumbnail" | "logo" | "icon", string>>;

export type SubmissionAnnouncement = {
  id: string;
  scheduledFor: string;
  status: "scheduled" | "sent";
  sentAt: string | null;
};

export type SubmissionDetail = SubmissionListItem & {
  note?: string;
  baseRevision: number | null;
  translate: boolean;
  author: SubmissionPerson;
  originalAuthor?: string | null;
  createdAt: string;
  definition: SubmissionDefinition | null;
  files: SubmissionFile[];
  assets: SubmissionAssets;
  pullRequest: {
    number: number | null;
    url: string | null;
    revision: number | null;
    error: string | null;
  };
  announcement: SubmissionAnnouncement | null;
  revisions: SubmissionRevisionSummary[];
  reviews: SubmissionReview[];
  history: SubmissionHistoryEntry[];
};

export class SubmissionRequestError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, code: string | null) {
    super(code ?? `HTTP_${status}`);
    this.status = status;
    this.code = code;
  }
}

const readError = async (response: Response): Promise<SubmissionRequestError> => {
  const body: unknown = await response.json().catch(() => null);

  return new SubmissionRequestError(response.status, isRecord(body) && typeof body.error === "string" ? body.error : null);
};

const readJson = async <T>(response: Response): Promise<T> => {
  if (response.ok) return (await response.json()) as T;

  throw await readError(response);
};

export const fetchCreations = async (): Promise<SubmissionListItem[]> =>
  (
    await readJson<{
      items: SubmissionListItem[];
    }>(await request("/me/creations"))
  ).items;

export type ReviewQueue = {
  items: QueueItem[];
  counts: Record<QueueFilter, number>;
};

export const fetchReviewQueue = async (status: QueueFilter = "pending"): Promise<ReviewQueue> =>
  readJson<ReviewQueue>(await request(`/presence-submissions/queue?status=${status}`));

export const fetchSubmission = async (id: string): Promise<SubmissionDetail> =>
  readJson<SubmissionDetail>(await request(`/presence-submissions/${encodeURIComponent(id)}`));

export type AiHistoryCall = {
  tool: string;
  target: string;
  status: "ok" | "error";
  ms: number;
  at: number;
  summary: string;
};

export type AiHistoryBlock = {
  submissionId: string;
  revision: number;
  author: SubmissionPerson;
  from: string;
  to: string;
  sentAt: string;
  calls: AiHistoryCall[];
};

export const fetchAiHistory = async (id: string): Promise<AiHistoryBlock[]> =>
  (
    await readJson<{
      blocks: AiHistoryBlock[];
    }>(await request(`/presence-submissions/${encodeURIComponent(id)}/ai-history`))
  ).blocks;

export const sendReview = async (id: string, review: {
  revision: number;
  verdict: ReviewVerdict;
  message: string;
  comments: FieldComment[];
}): Promise<void> => {
  await readJson<unknown>(
    await request(`/presence-submissions/${encodeURIComponent(id)}/reviews`, {
      method: "POST",
      body: JSON.stringify(review)
    })
  );
};

export type PublicationCheck = "published" | "closed" | "open" | "no-pull-request";

export const verifyPublication = async (id: string): Promise<PublicationCheck> =>
  (
    await readJson<{
      outcome: PublicationCheck;
    }>(await request(`/presence-submissions/${encodeURIComponent(id)}/verify`, { method: "POST" }))
  ).outcome;

export type PullRequestOutcome = "opened" | "collision" | "skipped" | "failed";

export const retrySubmissionPullRequest = async (id: string): Promise<PullRequestOutcome> =>
  (
    await readJson<{
      outcome: PullRequestOutcome;
    }>(await request(`/presence-submissions/${encodeURIComponent(id)}/pull-request`, { method: "POST" }))
  ).outcome;

export const publishSubmission = async (id: string, revision: number): Promise<void> => {
  await readJson<unknown>(
    await request(`/presence-submissions/${encodeURIComponent(id)}/publish`, {
      method: "POST",
      body: JSON.stringify({ revision })
    })
  );
};

export const publishAnnouncementNow = async (id: string): Promise<void> => {
  await readJson<unknown>(await request(`/presence-submissions/${encodeURIComponent(id)}/announcement/publish-now`, { method: "POST" }));
};

/** The Discord card as it will be posted. Nothing is published. */
export const downloadAnnouncementImage = async (id: string, filename: string): Promise<void> => {
  const response = await request(`/presence-submissions/${encodeURIComponent(id)}/announcement/image`);

  if (!response.ok) throw await readError(response);

  const url = URL.createObjectURL(await response.blob());
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};