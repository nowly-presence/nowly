import type { CreatorSubmission, SubmissionStatus } from "@nowly/presence-creator/creator-types";

export type SubmissionNoticeKind = "changes_requested" | "rejected" | "approved" | "in_progress" | "published" | "comment";

export type SubmissionNotice = {
  id: string;
  kind: SubmissionNoticeKind;
};

type NoticeStatus = Exclude<SubmissionStatus, "submitted">;

export type NotifiedMap = Record<string, string>;

const KEY_SEPARATOR = ":";
const COMMENT_VERDICT = "comment";

const NOTICE_STATUSES: readonly NoticeStatus[] = ["changes_requested", "rejected", "approved", "in_progress", "published"];

type Known = {
  status: string;
  reviewId: string;
};

export const submissionKey = (submission: CreatorSubmission): string =>
  [submission.status, submission.revision ?? 0, submission.lastReviewId ?? ""].join(KEY_SEPARATOR);

const parseKey = (key: string): Known => {
  const [status = "", , reviewId = ""] = key.split(KEY_SEPARATOR);
  return { status, reviewId };
};

const isNoticeStatus = (status: string): status is NoticeStatus => (NOTICE_STATUSES as readonly string[]).includes(status);

export const submissionNotice = (known: Known, next: CreatorSubmission): SubmissionNoticeKind | null => {
  if (known.status !== next.status) return isNoticeStatus(next.status) ? next.status : null;

  const reviewed = next.lastReviewId !== undefined && next.lastReviewId !== known.reviewId;
  return reviewed && next.lastReviewVerdict === COMMENT_VERDICT ? "comment" : null;
};

export const planSubmissionNotices = (latest: readonly CreatorSubmission[], local: Readonly<
  Record<string, CreatorSubmission>
>, notified: Readonly<NotifiedMap>): {
  notices: SubmissionNotice[];
  notified: NotifiedMap;
} => {
  const notices: SubmissionNotice[] = [];
  const next: NotifiedMap = {};

  for (const submission of latest) {
    const current = local[submission.id];

    if (!current) continue;

    const stored = notified[submission.id];
    const known = stored ? parseKey(stored) : { status: current.status, reviewId: submission.lastReviewId ?? "" };
    const kind = submissionNotice(known, submission);

    if (kind) notices.push({
      id: submission.id,
      kind
    });

    next[submission.id] = submissionKey(submission);
  }

  for (const id of Object.keys(local)) if (!(id in next) && id in notified) next[id] = notified[id];

  return {
    notices,
    notified: next
  };
};