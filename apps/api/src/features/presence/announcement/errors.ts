export type PresenceAnnouncementErrorCode = "PRESENCE_NOT_FOUND" | "ANNOUNCEMENT_NOT_SCHEDULED" | "ANNOUNCEMENT_UNAVAILABLE";

const STATUS_BY_CODE: Record<PresenceAnnouncementErrorCode, 404 | 409 | 503> = {
  PRESENCE_NOT_FOUND: 404,
  ANNOUNCEMENT_NOT_SCHEDULED: 409,
  ANNOUNCEMENT_UNAVAILABLE: 503
};

export class PresenceAnnouncementError extends Error {
  readonly code: PresenceAnnouncementErrorCode;
  readonly status: 404 | 409 | 503;
  readonly detail: string;

  constructor(code: PresenceAnnouncementErrorCode, detail: string) {
    super(code);
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.detail = detail;
  }
}