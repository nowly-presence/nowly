import { getEffectiveApiUrl } from "@/background/services/api-state";
import { getAccount, updateAccountUser } from "@/background/storage/account.store";
import { parseHiddenPresences, parseQueue, parseStaffCapabilities, parseSubmissionDetail, type AdminError, type AdminResult, type AnnouncementDraft, type FieldComment, type HiddenPresence, type QueueItem, type ReviewVerdict, type StaffAccess, type SubmissionDetail } from "@/shared/admin/admin-types";
import { parseSubmission } from "@nowly/presence-creator/creator-submission";
import type { CreatorSubmission } from "@nowly/presence-creator/creator-types";
import type { StoredAccount } from "@/shared/types";

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;
const HTTP_CONFLICT = 409;
const HTTP_BAD_REQUEST = 400;
const HTTP_UNPROCESSABLE = 422;

type Method = "GET" | "POST" | "PUT" | "DELETE";

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);

const errorForStatus = (status: number): AdminError => {
  if (status === HTTP_UNAUTHORIZED) return "UNAUTHORIZED";
  if (status === HTTP_FORBIDDEN) return "FORBIDDEN";
  if (status === HTTP_NOT_FOUND) return "NOT_FOUND";
  if (status === HTTP_CONFLICT) return "CONFLICT";
  if (status === HTTP_BAD_REQUEST || status === HTTP_UNPROCESSABLE) return "INVALID";

  return "UNAVAILABLE";
};

const call = async <T>(account: StoredAccount, method: Method, path: string, parse: (body: unknown) => T | null, body?: unknown): Promise<AdminResult<T>> => {
  try {
    const response = await fetch(`${getEffectiveApiUrl()}${path}`, {
      method,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${account.token}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" })
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });

    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) return {
      ok: false,
      error: errorForStatus(response.status),
      message: isRecord(payload) && typeof payload.message === "string" ? payload.message : undefined
    };

    const data = parse(payload);
    return data === null ? { ok: false, error: "UNAVAILABLE" } : { ok: true, data };
  } catch {
    return {
      ok: false,
      error: "NETWORK"
    };
  }
};

const withAccount = async <T>(run: (account: StoredAccount) => Promise<AdminResult<T>>): Promise<AdminResult<T>> => {
  const account = await getAccount();
  return account ? run(account) : { ok: false, error: "UNAUTHORIZED" };
};

const accept = (): true => true;

export const getStaffAccess = async (): Promise<StaffAccess | null> => {
  const account = await getAccount();

  if (!account) return null;

  const fresh = await call(account, "GET", "/me", parseStaffCapabilities);

  const capabilities = fresh.ok ? fresh.data : (account.user.capabilities ?? []);

  const changed = fresh.ok && capabilities.join() !== (account.user.capabilities ?? []).join();

  if (changed) await updateAccountUser({ ...account.user, capabilities }).catch(() => undefined);

  return { capabilities };
};

export const fetchReviewQueue = (): Promise<AdminResult<QueueItem[]>> =>
  withAccount((account) => call(account, "GET", "/presence-submissions/queue", parseQueue));

export const fetchSubmissionDetail = (id: string): Promise<AdminResult<SubmissionDetail>> =>
  withAccount((account) => call(account, "GET", `/presence-submissions/${encodeURIComponent(id)}`, parseSubmissionDetail));

export const sendReview = (input: {
  id: string;
  revision: number;
  verdict: ReviewVerdict;
  message: string;
  comments: FieldComment[];
}): Promise<AdminResult<CreatorSubmission>> =>
  withAccount((account) =>
    call(account, "POST", `/presence-submissions/${encodeURIComponent(input.id)}/reviews`, parseSubmission, {
      revision: input.revision,
      verdict: input.verdict,
      message: input.message,
      comments: input.comments
    })
  );

export const publishSubmission = (id: string, revision: number): Promise<AdminResult<CreatorSubmission>> =>
  withAccount((account) => call(account, "POST", `/presence-submissions/${encodeURIComponent(id)}/publish`, parseSubmission, { revision }));

export const retryPullRequest = (id: string): Promise<AdminResult<true>> =>
  withAccount((account) => call(account, "POST", `/presence-submissions/${encodeURIComponent(id)}/pull-request`, accept, {}));

export const fetchHiddenPresences = (): Promise<AdminResult<HiddenPresence[]>> =>
  withAccount((account) => call(account, "GET", "/admin/presences/hidden", parseHiddenPresences));

export const setPresenceHidden = (slug: string, hidden: boolean): Promise<AdminResult<true>> =>
  withAccount((account) => call(account, "PUT", `/admin/presences/${encodeURIComponent(slug)}/hidden`, accept, { hidden }));

export const deletePresence = (slug: string): Promise<AdminResult<true>> =>
  withAccount((account) => call(account, "DELETE", `/admin/presences/${encodeURIComponent(slug)}`, accept));

export const createAnnouncement = (input: AnnouncementDraft): Promise<AdminResult<true>> =>
  withAccount((account) => call(account, "POST", "/announcements", accept, input));