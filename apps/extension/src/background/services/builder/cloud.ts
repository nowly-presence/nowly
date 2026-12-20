import { getEffectiveApiUrl } from "@/background/services/api-state";
import { getAccount } from "@/background/storage/account.store";
import type { AiToolResult } from "@/background/services/builder/tools";
import { AI_CATALOG } from "@/shared/builder/catalog";

const CLOUD_TOKEN_KEY = "aiCloudToken";
const POLL_TIMEOUT_MS = 35_000;
const REQUEST_TIMEOUT_MS = 15_000;
const RETRY_MS = 3000;
const HTTP_UNAUTHORIZED = 401;

export const AI_CLOUD_ALARM = "ai-cloud-keepalive";

export type CloudEvent = {
  type: "hello";
  client: string;
} | {
  type: "call";
  callId: string;
  tool: string;
  input: unknown;
};

export type CloudHandlers = {
  isActive: () => Promise<boolean>;
  onEvent: (event: CloudEvent) => void;
  onSignedOut: () => void;
};

type StoredCloudToken = {
  token: string;
  userId: string;
};

let controller: AbortController | null = null;
let looping = false;

export const cloudUrl = (): string => `${getEffectiveApiUrl()}/mcp`;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

const parseEvent = (value: unknown): CloudEvent | null => {
  if (!isObject(value)) return null;

  if (value.type === "hello" && typeof value.client === "string") return {
    type: "hello",
    client: value.client
  };

  if (value.type === "call" && typeof value.callId === "string" && typeof value.tool === "string") return {
    type: "call",
    callId: value.callId,
    tool: value.tool,
    input: value.input
  };

  return null;
};

const api = (path: string, token: string, method: "POST" | "DELETE", body: unknown, signal: AbortSignal): Promise<Response> =>
  fetch(`${cloudUrl()}${path}`, {
    method,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body ?? {}),
    signal
  });

const timeout = (ms: number): AbortSignal => AbortSignal.timeout(ms);

const readStoredToken = async (): Promise<StoredCloudToken | null> => {
  const stored: unknown = (await chrome.storage.local.get(CLOUD_TOKEN_KEY))[CLOUD_TOKEN_KEY];
  return isObject(stored) && typeof stored.token === "string" && typeof stored.userId === "string" ? { token: stored.token, userId: stored.userId } : null;
};

export const ensureCloudToken = async (): Promise<string | null> => {
  const account = await getAccount();

  if (!account) return null;

  const stored = await readStoredToken();

  if (stored?.userId === account.user.id) return stored.token;

  const response = await api("/tokens", account.token, "POST", {}, timeout(REQUEST_TIMEOUT_MS)).catch(() => null);

  const body: unknown = response?.ok ? await response.json().catch(() => null) : null;

  if (!isObject(body) || typeof body.token !== "string") return null;

  await chrome.storage.local.set({
    [CLOUD_TOKEN_KEY]: {
      token: body.token,
      userId: account.user.id
    } satisfies StoredCloudToken
  });
  return body.token;
};

export const revokeCloudToken = async (): Promise<void> => {
  const account = await getAccount();

  await chrome.storage.local.remove(CLOUD_TOKEN_KEY);

  if (account) await api("/tokens", account.token, "DELETE", undefined, timeout(REQUEST_TIMEOUT_MS)).catch(() => undefined);
};

export const sendCloudResult = async (callId: string, result: AiToolResult): Promise<void> => {
  const account = await getAccount();

  if (!account) return;

  const payload = result.ok ? { ok: true, summary: result.summary, data: result.data, image: result.image } : { ok: false, error: result.error };
  await api(
    "/relay/result",
    account.token,
    "POST",
    {
      callId,
      result: payload
    },
    timeout(REQUEST_TIMEOUT_MS)
  ).catch(() => undefined);
};

const catalogPayload = () =>
  AI_CATALOG.map((entry) => ({
    name: entry.name,
    description: entry.description,
    inputSchema: entry.schema
  }));

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const runCloud = async (handlers: CloudHandlers): Promise<void> => {
  if (looping) return;

  looping = true;
  controller = new AbortController();
  let sendTools = true;

  try {
    while (await handlers.isActive()) {
      const account = await getAccount();

      if (!account) {
        handlers.onSignedOut();
        return;
      }

      try {
        const signal = AbortSignal.any([
          controller.signal,
          timeout(POLL_TIMEOUT_MS)
        ]);
        const response = await api("/relay/poll", account.token, "POST", sendTools ? { tools: catalogPayload() } : {}, signal);

        if (response.status === HTTP_UNAUTHORIZED) {
          handlers.onSignedOut();
          return;
        }

        if (!response.ok) throw new Error("POLL_FAILED");

        const body: unknown = await response.json();

        const events = isObject(body) && Array.isArray(body.events) ? body.events : [];
        sendTools = isObject(body) && body.needsTools === true;

        for (const event of events.map(parseEvent)) if (event) handlers.onEvent(event);
      } catch {
        if (controller.signal.aborted) return;

        sendTools = true;
        await sleep(RETRY_MS);
      }
    }
  } finally {
    looping = false;
  }
};

export const stopCloud = async (): Promise<void> => {
  controller?.abort();
  const account = await getAccount();

  if (account) await api("/relay/disconnect", account.token, "POST", {}, timeout(REQUEST_TIMEOUT_MS)).catch(() => undefined);
};