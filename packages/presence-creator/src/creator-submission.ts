import type { CreatorTextFile } from "./creator-export";
import type { CreatorDefinition, DefinitionProblem } from "./creator-schema";
import type { CreatorIssue } from "./creator-validation";
import { isEditableSubmissionStatus } from "./creator-submission-policy";
import type { CreatorAuthor, CreatorDraft, CreatorSubmission, CreatorTestReport, SubmissionStatus } from "./creator-types";

export type CreatorAccountUser = {
  id: string;
  name: string;
  image: string | null;
  discordId: string | null;
};

export type CreatorAccount = {
  user: CreatorAccountUser;
  creator: boolean;
};

export type CreatorSubmissionPayload = {
  definition: CreatorDefinition;
  translate: boolean;
  baseRevision?: number;
  test?: CreatorTestReport;
  shareAiHistory?: boolean;
  files: CreatorTextFile[];
  assets: {
    logo: string;
    icon: string;
    thumbnail: string;
    thumbnailRightsConfirmed: boolean;
  };
};

export const SUBMISSION_REFUSALS = [
  "NAME_TAKEN",
  "STALE_REVISION",
  "CODE_CHANGED",
  "SUBMISSION_PENDING",
  "ADULT_SITE",
  "MALICIOUS_SITE",
  "DISCORD_APP_RESERVED",
  "SUBMISSION_LOCKED",
  "NOT_CREATOR_PRESENCE"
] as const;

export type SubmissionRefusal = (typeof SUBMISSION_REFUSALS)[number];

export type CreatorSubmitError = "UNAUTHORIZED" | "CREATOR_REQUIRED" | "UNAVAILABLE" | "INVALID" | "NETWORK" | "TOO_LARGE" | "RATE_LIMITED" | SubmissionRefusal;

export type PublishedPresenceError = "UNAUTHORIZED" | "NOT_FOUND" | "CODE_CHANGED" | "UNAVAILABLE" | "NETWORK";

export type PublishedPresenceResult = {
  ok: true;
  revision: number;
  draft: CreatorDraft;
} | {
  ok: false;
  error: PublishedPresenceError;
};

export type SubmissionImageProblem = {
  kind: "logo" | "icon" | "thumbnail";
  reason: "format" | "size" | "dimensions" | "transparency";
};

export type CreatorSubmitResult = {
  ok: true;
  submission: CreatorSubmission;
} | {
  ok: false;
  error: CreatorSubmitError;
  message?: string;
  problems?: DefinitionProblem[];
  issues?: CreatorIssue[];
  image?: SubmissionImageProblem;
};

export const SUBMISSION_STATUSES: readonly SubmissionStatus[] = ["submitted", "changes_requested", "approved", "in_progress", "published", "rejected"];

export const SUBMISSION_TIMELINE: readonly SubmissionStatus[] = ["submitted", "approved", "in_progress", "published"];

export const isSubmissionStatus = (value: unknown): value is SubmissionStatus =>
  typeof value === "string" && (SUBMISSION_STATUSES as readonly string[]).includes(value);

export const authorFromAccount = (account: CreatorAccount): CreatorAuthor => ({
  name: account.user.name,
  discord: account.user.discordId ?? undefined
});

export const sameAuthor = (a: CreatorAuthor, b: CreatorAuthor): boolean => a.name === b.name && a.github === b.github && a.discord === b.discord;

export const parseSubmission = (value: unknown): CreatorSubmission | null => {
  if (!value || typeof value !== "object") return null;

  const record = value as Record<string, unknown>;

  if (typeof record.id !== "string" || !isSubmissionStatus(record.status)) return null;

  const lastReview = record.lastReview && typeof record.lastReview === "object" ? (record.lastReview as Record<string, unknown>) : null;

  return {
    id: record.id,
    status: record.status,
    revision: typeof record.revision === "number" ? record.revision : undefined,
    updatedAt: typeof record.updatedAt === "string" ? Date.parse(record.updatedAt) || Date.now() : Date.now(),
    prUrl: typeof record.prUrl === "string" ? record.prUrl : undefined,
    note: typeof record.note === "string" ? record.note : undefined,
    lastReviewId: typeof lastReview?.id === "string" ? lastReview.id : undefined,
    lastReviewVerdict: typeof lastReview?.verdict === "string" ? lastReview.verdict : undefined
  };
};

export const canEditSubmission = (submission: CreatorSubmission | undefined): boolean => !submission || isEditableSubmissionStatus(submission.status);