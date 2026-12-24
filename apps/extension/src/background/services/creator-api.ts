import { signOutLocally } from "@/background/services/account-sync";
import { getEffectiveApiUrl } from "@/background/services/api-state";
import { loadAiHistory, markAiHistorySent } from "@/background/storage/ai-history.store";
import { unsentCalls } from "@/shared/builder/history";
import { getAccount } from "@/background/storage/account.store";
import { parseSubmission, SUBMISSION_REFUSALS, type CreatorAccount, type CreatorSubmissionPayload, type CreatorSubmitResult, type SubmissionImageProblem } from "@nowly/presence-creator/creator-submission";
import type { CreatorSubmission } from "@nowly/presence-creator/creator-types";
import type { DefinitionProblem } from "@nowly/presence-creator/creator-schema";
import type { CreatorIssue } from "@nowly/presence-creator/creator-validation";
import type { StoredAccount } from "@/shared/types";

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;
const HTTP_CONFLICT = 409;
const HTTP_UNPROCESSABLE = 422;
const HTTP_TOO_LARGE = 413;
const HTTP_RATE_LIMITED = 429;

const isCreatorAccount = (account: StoredAccount | null): account is StoredAccount => Boolean(account?.scopes.includes("creator") && account.user.discordId);

export const getCreatorAccount = async (): Promise<CreatorAccount | null> => {
  const account = await getAccount();
  return account ? { user: account.user, creator: isCreatorAccount(account) } : null;
};

const errorMessage = (body: unknown): string | undefined =>
  body &&
  typeof body === "object" &&
  typeof (
    body as {
      message?: unknown;
    }
  ).message === "string"
    ? (
        body as {
          message: string;
        }
      ).message
    : undefined;

const listOf = <T>(body: unknown, key: string): T[] | undefined => {
  const value = body && typeof body === "object" ? (body as Record<string, unknown>)[key] : undefined;
  return Array.isArray(value) ? (value as T[]) : undefined;
};

const imageOf = (body: unknown): SubmissionImageProblem | undefined => {
  const value = body && typeof body === "object" ? (body as Record<string, unknown>).image : undefined;
  return value && typeof value === "object" ? (value as SubmissionImageProblem) : undefined;
};

const refusal = (body: unknown) => {
  const code = body && typeof body === "object" && "error" in body ? body.error : null;
  return SUBMISSION_REFUSALS.find((value) => value === code);
};

export const submitPresence = async (payload: CreatorSubmissionPayload): Promise<CreatorSubmitResult> => {
  const account = await getAccount();

  if (!account) return {
    ok: false,
    error: "UNAUTHORIZED"
  };
  if (!isCreatorAccount(account)) return {
    ok: false,
    error: "CREATOR_REQUIRED"
  };

  try {
    const { shareAiHistory, ...rest } = payload;
    const aiCalls = shareAiHistory ? unsentCalls((await loadAiHistory())[payload.definition.id]) : [];
    const response = await fetch(`${getEffectiveApiUrl()}/me/presence-submissions`, {
      method: "POST",
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${account.token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ ...rest, aiCalls })
    });

    if (response.status === HTTP_UNAUTHORIZED) {
      if ((await getAccount())?.token === account.token) await signOutLocally();

      return {
        ok: false,
        error: "UNAUTHORIZED"
      };
    }
    if (response.status === HTTP_FORBIDDEN) return {
      ok: false,
      error: "CREATOR_REQUIRED"
    };
    if (response.status === HTTP_TOO_LARGE) return {
      ok: false,
      error: "TOO_LARGE"
    };
    if (response.status === HTTP_RATE_LIMITED) return {
      ok: false,
      error: "RATE_LIMITED"
    };
    if (response.status === HTTP_NOT_FOUND) return {
      ok: false,
      error: "UNAVAILABLE"
    };

    const body: unknown = await response.json().catch(() => null);

    if (response.status === HTTP_UNPROCESSABLE) return {
      ok: false,
      error: "INVALID",
      message: errorMessage(body),
      problems: listOf<DefinitionProblem>(body, "problems"),
      issues: listOf<CreatorIssue>(body, "issues"),
      image: imageOf(body)
    };

    const refused = response.status === HTTP_CONFLICT ? refusal(body) : undefined;

    if (refused) return {
      ok: false,
      error: refused
    };

    const submission = response.ok ? parseSubmission(body) : null;

    if (submission && aiCalls.length > 0) await markAiHistorySent(payload.definition.id, Math.max(...aiCalls.map((call) => call.at))).catch(() => undefined);

    return submission ? { ok: true, submission } : { ok: false, error: "UNAVAILABLE" };
  } catch {
    return {
      ok: false,
      error: "NETWORK"
    };
  }
};

export const fetchPublishedCreations = async (): Promise<
  Array<{
    slug: string;
    name: string;
  }>
> => {
  const account = await getAccount();

  if (!isCreatorAccount(account)) return [];

  try {
    const response = await fetch(`${getEffectiveApiUrl()}/me/published-presences`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${account.token}` }
    });

    if (!response.ok) return [];

    const body = (await response.json()) as {
      items?: unknown;
    } | null;

    return Array.isArray(body?.items)
      ? body.items.flatMap((item: unknown) => {
          const { slug, name } = (item ?? {}) as Record<string, unknown>;
          return typeof slug === "string" && typeof name === "string" ? [{ slug, name }] : [];
        })
      : [];
  } catch {
    return [];
  }
};

export const dismissSubmission = async (id: string): Promise<boolean> => {
  const account = await getAccount();

  if (!isCreatorAccount(account)) return false;

  try {
    const response = await fetch(`${getEffectiveApiUrl()}/me/presence-submissions/${encodeURIComponent(id)}`, {
      method: "DELETE",
      cache: "no-store",
      headers: { Authorization: `Bearer ${account.token}` }
    });
    return response.ok || response.status === HTTP_NOT_FOUND;
  } catch {
    return false;
  }
};

export const fetchSubmissions = async (ids: string[]): Promise<CreatorSubmission[]> => {
  const account = await getAccount();

  if (!isCreatorAccount(account) || ids.length === 0) return [];

  try {
    const response = await fetch(`${getEffectiveApiUrl()}/me/presence-submissions?ids=${ids.map(encodeURIComponent).join(",")}`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${account.token}` }
    });

    if (!response.ok) return [];

    const body: unknown = await response.json();
    return Array.isArray(body) ? body.flatMap((entry) => parseSubmission(entry) ?? []) : [];
  } catch {
    return [];
  }
};