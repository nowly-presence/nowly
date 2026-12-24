export type SubmissionErrorCode =
  | "CREATOR_REQUIRED"
  | "INVALID_DEFINITION"
  | "INVALID_IMAGE"
  | "STORAGE_UNAVAILABLE"
  | "NOT_CREATOR_PRESENCE"
  | "NAME_TAKEN"
  | "CODE_CHANGED"
  | "REPOSITORY_UNAVAILABLE"
  | "SUBMISSION_PENDING"
  | "SUBMISSION_LOCKED"
  | "SUBMISSION_NOT_FOUND"
  | "STALE_REVISION"
  | "INVALID_TRANSITION"
  | "OWN_SUBMISSION"
  | "NOT_PUBLISHING"
  | "ADULT_SITE"
  | "MALICIOUS_SITE"
  | "DISCORD_APP_RESERVED"
  | "ANNOUNCEMENT_NOT_SCHEDULED"
  | "ANNOUNCEMENT_FAILED";

const STATUS_BY_CODE: Record<SubmissionErrorCode, 403 | 404 | 409 | 422 | 503> = {
  CREATOR_REQUIRED: 403,
  INVALID_DEFINITION: 422,
  INVALID_IMAGE: 422,
  STORAGE_UNAVAILABLE: 503,
  NOT_CREATOR_PRESENCE: 409,
  NAME_TAKEN: 409,
  CODE_CHANGED: 409,
  REPOSITORY_UNAVAILABLE: 503,
  SUBMISSION_PENDING: 409,
  SUBMISSION_LOCKED: 409,
  SUBMISSION_NOT_FOUND: 404,
  STALE_REVISION: 409,
  INVALID_TRANSITION: 409,
  OWN_SUBMISSION: 403,
  NOT_PUBLISHING: 409,
  ADULT_SITE: 409,
  MALICIOUS_SITE: 409,
  DISCORD_APP_RESERVED: 409,
  ANNOUNCEMENT_NOT_SCHEDULED: 409,
  ANNOUNCEMENT_FAILED: 503
};

export class SubmissionError extends Error {
  readonly code: SubmissionErrorCode;
  readonly status: 403 | 404 | 409 | 422 | 503;
  readonly detail: string;
  readonly extra: Record<string, unknown>;

  constructor(code: SubmissionErrorCode, detail: string, extra: Record<string, unknown> = {}) {
    super(code);
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.detail = detail;
    this.extra = extra;
  }
}