import { apiFetch as request, ensureOk } from "@/lib/api-client";

export const REPORT_STATUSES = ["new", "in_progress", "info_requested", "fixed", "closed"] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_MESSAGE_MAX_LENGTH = 2000;
export const REPORT_ATTACHMENTS_MAX = 2;
export const REPORT_ATTACHMENT_MAX_BYTES = 4 * 1024 * 1024;
export const REPORT_CHOICES_MIN = 2;
export const REPORT_CHOICES_MAX = 6;
export const REPORT_POLL_MS = 30_000;

export type ReportFilter = "todo" | "waiting" | "mine" | "all";

export type ReportMessage = {
  id: string;
  authorRole: "reporter" | "staff" | "system";
  authorName: string | null;
  authorAvatar: string | null;
  authorStaffRole: string | null;
  kind: "message" | "info_request" | "status_change" | "note";
  visibility: "public" | "internal";
  body: string;
  choices: string[] | null;
  answerTo: string | null;
  statusTo: ReportStatus | null;
  attachments: string[];
  createdAt: string;
};

export type ReportSummary = {
  id: string;
  slug: string;
  status: ReportStatus;
  reporterLabel: string;
  assigneeId: string | null;
  lastMessageAt: string;
  createdAt: string;
  unread: boolean;
  lastMessage: {
    authorRole: string;
    body: string;
  } | null;
};

export type ReportDetail = {
  id: string;
  slug: string;
  status: ReportStatus;
  reporterLabel: string;
  anonymous: boolean;
  assigneeId: string | null;
  createdAt: string;
  messages: ReportMessage[];
};

export type ReportSend = {
  message: string;
  visibility: "public" | "internal";
  noteOn?: string;
  statusTo?: ReportStatus;
  choices?: string[];
  attachments?: string[];
};

const FILTER_QUERY: Record<ReportFilter, string> = {
  todo: "?status=new",
  waiting: "?status=info_requested",
  mine: "?mine=1",
  all: ""
};

const json = async <T>(response: Response): Promise<T> => (await ensureOk(response)).json() as Promise<T>;

export const fetchReports = async (filter: ReportFilter) =>
  (
    await json<{
      reports: ReportSummary[];
    }>(await request(`/admin/presence-reports${FILTER_QUERY[filter]}`))
  ).reports;

export const fetchReport = (id: string) => request(`/admin/presence-reports/${encodeURIComponent(id)}`).then((response) => json<ReportDetail>(response));

export const sendReportMessage = async (id: string, input: ReportSend) => {
  await ensureOk(
    await request(`/admin/presence-reports/${encodeURIComponent(id)}/messages`, {
      method: "POST",
      body: JSON.stringify(input)
    })
  );
};

export const assignReport = async (id: string, assigneeId: string | null) => {
  await ensureOk(
    await request(`/admin/presence-reports/${encodeURIComponent(id)}/assignee`, {
      method: "PUT",
      body: JSON.stringify({ assigneeId })
    })
  );
};

export const deleteReport = async (id: string) => {
  await ensureOk(await request(`/admin/presence-reports/${encodeURIComponent(id)}`, { method: "DELETE" }));
};

export const translateReportMessage = async (id: string, messageId: string, locale: string): Promise<string> => {
  const response = await request(`/admin/presence-reports/${encodeURIComponent(id)}/messages/${encodeURIComponent(messageId)}/translate`, {
    method: "POST",
    body: JSON.stringify({ locale })
  });
  return (
    await json<{
      text: string;
    }>(response)
  ).text;
};