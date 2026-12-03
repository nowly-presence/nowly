import { getEffectiveApiUrl } from "@/background/services/api-state";
import { getAccount } from "@/background/storage/account.store";
import { parseSubmissionDetail, type SubmissionDetail, type SubmissionError, type SubmissionResult } from "@/shared/creator/submission-types";

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;
const HTTP_CONFLICT = 409;
const HTTP_BAD_REQUEST = 400;
const HTTP_UNPROCESSABLE = 422;

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);

const errorForStatus = (status: number): SubmissionError => {
  if (status === HTTP_UNAUTHORIZED) return "UNAUTHORIZED";
  if (status === HTTP_FORBIDDEN) return "FORBIDDEN";
  if (status === HTTP_NOT_FOUND) return "NOT_FOUND";
  if (status === HTTP_CONFLICT) return "CONFLICT";
  if (status === HTTP_BAD_REQUEST || status === HTTP_UNPROCESSABLE) return "INVALID";

  return "UNAVAILABLE";
};

export const fetchSubmissionDetail = async (id: string): Promise<SubmissionResult<SubmissionDetail>> => {
  const account = await getAccount();

  if (!account) return {
    ok: false,
    error: "UNAUTHORIZED"
  };

  try {
    const response = await fetch(`${getEffectiveApiUrl()}/presence-submissions/${encodeURIComponent(id)}`, {
      method: "GET",
      cache: "no-store",
      headers: { Authorization: `Bearer ${account.token}` }
    });

    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) return {
      ok: false,
      error: errorForStatus(response.status),
      message: isRecord(payload) && typeof payload.message === "string" ? payload.message : undefined
    };

    const data = parseSubmissionDetail(payload);
    return data === null ? { ok: false, error: "UNAVAILABLE" } : { ok: true, data };
  } catch {
    return {
      ok: false,
      error: "NETWORK"
    };
  }
};