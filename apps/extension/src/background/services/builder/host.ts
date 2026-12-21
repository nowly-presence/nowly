import { AI_CLOUD_ALARM, cloudUrl, ensureCloudToken, revokeCloudToken, runCloud, sendCloudResult, stopCloud, type CloudEvent } from "@/background/services/builder/cloud";
import { runAiTool, type AiToolResult, type OpReporter } from "@/background/services/builder/tools";
import { onNativeResponse, postNative } from "@/background/services/native";
import { createSerialQueue } from "@/background/storage/serial-queue";
import { AI_CATALOG, focusOf } from "@/shared/builder/catalog";
import { AI_CALLS_MAX, AI_SERVER_KEY, AI_SESSION_KEY, emptyAiSession, NO_AI_SCOPES, normalizeAiSession, type AiCall, type AiCommand, type AiMode, type AiScopes, type AiSession } from "@/shared/builder/session";
import { getAccount } from "@/background/storage/account.store";
import { recordAiCall } from "@/background/storage/ai-history.store";
import { clipLogText } from "@/shared/builder/history";
import { loadDrafts } from "@/shared/creator/creator-storage";
import type { NativeResponse } from "@/shared/types";

const DEFAULT_PORT = 47821;
const TOKEN_PREFIX = "nwl_";
const TOKEN_BYTES = 16;
const HEX_RADIX = 16;
const HEX_WIDTH = 2;
const HOST_ANSWER_TIMEOUT_MS = 5000;

type AiServerConfig = {
  port: number;
  token: string;
};

const AI_GRANTS_KEY = "aiGrants";

const queue = createSerialQueue();

const loadGrants = async (): Promise<Record<string, AiScopes>> => {
  const stored: unknown = (await chrome.storage.local.get(AI_GRANTS_KEY))[AI_GRANTS_KEY];
  return stored && typeof stored === "object" ? (stored as Record<string, AiScopes>) : {};
};

const saveGrant = async (client: string, scopes: AiScopes | null): Promise<void> => {
  const { [client]: _removed, ...rest } = await loadGrants();
  await chrome.storage.local.set({ [AI_GRANTS_KEY]: scopes ? { ...rest, [client]: scopes } : rest });
};

const readSession = async (): Promise<AiSession> => normalizeAiSession((await chrome.storage.session.get(AI_SESSION_KEY))[AI_SESSION_KEY]);

const patchSession = (change: Partial<AiSession> | ((current: AiSession) => Partial<AiSession>)): Promise<AiSession> =>
  queue(async () => {
    const current = await readSession();

    const next = { ...current, ...(typeof change === "function" ? change(current) : change) };
    await chrome.storage.session.set({ [AI_SESSION_KEY]: next });
    return next;
  });

const newToken = (): string =>
  TOKEN_PREFIX + Array.from(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)), (byte) => byte.toString(HEX_RADIX).padStart(HEX_WIDTH, "0")).join("");

const loadServer = async (): Promise<AiServerConfig> => {
  const stored: unknown = (await chrome.storage.local.get(AI_SERVER_KEY))[AI_SERVER_KEY];
  const known = stored && typeof stored === "object" ? (stored as Partial<AiServerConfig>) : {};
  const config = {
    port: known.port ?? DEFAULT_PORT,
    token: known.token ?? newToken()
  };
  await chrome.storage.local.set({ [AI_SERVER_KEY]: config });
  return config;
};

const CLOUD_ALARM_PERIOD_MINUTES = 1;

const startServer = async (): Promise<void> => {
  const config = await loadServer();
  await patchSession({
    ...emptyAiSession(),
    mode: "local",
    host: "waiting",
    token: config.token
  });

  if (
    !postNative({
      type: "AI_START",
      ai: config
    })
  ) {
    await patchSession({
      host: "ready",
      error: "NO_HOST"
    });
    return;
  }

  postNative({
    type: "AI_CATALOG",
    ai: { tools: AI_CATALOG }
  });

  setTimeout(() => {
    void patchSession((current) => (current.host === "waiting" && current.port === 0 ? { host: "ready", error: "HOST_OUTDATED" } : {}));
  }, HOST_ANSWER_TIMEOUT_MS);
};

const setScopes = (scopes: Record<string, boolean> | null): void => {
  postNative({
    type: "AI_SCOPES",
    ai: { scopes }
  });
};

const isCloud = async (): Promise<boolean> => (await readSession()).mode === "cloud";

const cloudActive = async (): Promise<boolean> => {
  const session = await readSession();
  return session.mode === "cloud" && session.host !== "ready" && session.host !== "unsupported";
};

const cloudHandlers = {
  isActive: cloudActive,
  onEvent: (event: CloudEvent): void => {
    if (event.type === "hello") void greet(event.client);
    else void handleCall(event.callId, event.tool, event.input);
  },
  onSignedOut: (): void => {
    void chrome.alarms.clear(AI_CLOUD_ALARM);
    void patchSession((current) => ({
      ...emptyAiSession(),
      mode: current.mode,
      error: "SIGNED_OUT"
    }));
  }
};

const startCloud = async (): Promise<void> => {
  if (!(await getAccount())) {
    await patchSession({
      ...emptyAiSession(),
      mode: "cloud",
      error: "NO_ACCOUNT"
    });
    return;
  }

  const token = await ensureCloudToken();

  if (!token) {
    await patchSession({
      ...emptyAiSession(),
      mode: "cloud",
      error: "CLOUD_UNAVAILABLE"
    });
    return;
  }

  await patchSession({
    ...emptyAiSession(),
    mode: "cloud",
    host: "waiting",
    token,
    url: cloudUrl()
  });
  await chrome.alarms.create(AI_CLOUD_ALARM, { periodInMinutes: CLOUD_ALARM_PERIOD_MINUTES });
  void runCloud(cloudHandlers);
};

const stopCloudSession = async (): Promise<void> => {
  await chrome.alarms.clear(AI_CLOUD_ALARM);
  await patchSession((current) => ({
    ...emptyAiSession(),
    mode: current.mode
  }));
  await stopCloud();
};

const resumeCloud = async (): Promise<void> => {
  if (await cloudActive()) void runCloud(cloudHandlers);
};

const switchMode = async (mode: AiMode): Promise<void> => {
  if ((await readSession()).host === "ready") await patchSession({ ...emptyAiSession(), mode });
};

export const runAiCommand = async (request: AiCommand): Promise<void> => {
  switch (request.command) {
    case "mode":
      return switchMode(request.mode === "local" ? "local" : "cloud");
    case "resetToken": {
      await revokeCloudToken();
      const token = await ensureCloudToken();
      if (token) await patchSession({ token });
      return;
    }
    case "start":
      return (await isCloud()) ? startCloud() : startServer();
    case "stop":
      if (await isCloud()) return stopCloudSession();

      postNative({
        type: "AI_STOP",
        ai: {}
      });
      await patchSession((current) => ({
        ...emptyAiSession(),
        mode: "local",
        token: current.token
      }));
      return;
    case "allow": {
      const scopes = request.scopes ?? NO_AI_SCOPES;
      if (!(await isCloud())) setScopes(scopes);
      await saveGrant((await readSession()).client, scopes);
      await patchSession({
        host: "live",
        scopes,
        calls: []
      });
      return;
    }
    case "deny":
      if (!(await isCloud())) setScopes(NO_AI_SCOPES);
      await patchSession({
        host: "waiting",
        client: "",
        scopes: NO_AI_SCOPES
      });
      return;
    case "revoke":
      await saveGrant((await readSession()).client, null);
      if (!(await isCloud())) setScopes(null);
      await patchSession({
        host: "authorize",
        following: false,
        scopes: NO_AI_SCOPES,
        calls: []
      });
      return;
    case "follow":
      await patchSession({ following: request.following === true });
  }
};

const targetOf = async (input: unknown): Promise<string> => {
  const id =
    input && typeof input === "object"
      ? (
          input as {
            presenceId?: unknown;
          }
        ).presenceId
      : undefined;
  return typeof id === "string" ? ((await loadDrafts())[id]?.name ?? "") : "";
};

const FOLLOW_START_MS = 700;
const FOLLOW_OP_MS = 1500;
const FOLLOW_CALL_MS = 1200;
const FOLLOW_BUDGET_MS = 20000;

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const execute = async (tool: string, input: unknown, session: AiSession, onOp?: OpReporter): Promise<AiToolResult> => {
  const entry = AI_CATALOG.find((candidate) => candidate.name === tool);

  if (!entry) return {
    ok: false,
    error: `Unknown tool "${tool}".`
  };

  if (!session.scopes[entry.scope]) return {
    ok: false,
    error: "The user did not allow this kind of tool."
  };

  return runAiTool(tool, input, onOp).catch((error) => ({
    ok: false,
    error: error instanceof Error ? error.message : "Tool failed."
  }));
};

const handleCall = async (callId: string, tool: string, input: unknown): Promise<void> => {
  const presenceIdOf = (tool: string, input: unknown, result: AiToolResult): string => {
    const id =
      input && typeof input === "object"
        ? (
            input as {
              presenceId?: unknown;
            }
          ).presenceId
        : undefined;

    if (typeof id === "string" && id) return id;

    const created =
      result.ok && tool === "create_presence" && result.data && typeof result.data === "object"
        ? (
            result.data as {
              id?: unknown;
            }
          ).id
        : undefined;
    return typeof created === "string" ? created : "";
  };

  const started = Date.now();
  const call: AiCall = {
    id: callId,
    tool,
    target: "",
    summary: "",
    status: "running",
    ms: 0,
    at: started,
    ...focusOf(tool, input)
  };
  const session = await patchSession((current) => ({ calls: [call, ...current.calls].slice(0, AI_CALLS_MAX) }));

  const following = (await readSession()).following;
  let opIndex = 0;
  const onOp: OpReporter = async (op, total) => {
    const entry: AiCall = {
      id: `${callId}.${opIndex++}`,
      tool: op.tool,
      target: "",
      summary: "",
      status: "ok",
      ms: 0,
      at: Date.now(),
      ...focusOf(op.tool, op.input)
    };

    await patchSession((current) => ({ calls: [entry, ...current.calls].slice(0, AI_CALLS_MAX) }));
    await pause(Math.min(FOLLOW_OP_MS, Math.floor(FOLLOW_BUDGET_MS / total)));
  };

  if (following) await pause(FOLLOW_START_MS);

  const result = await execute(tool, input, session, following ? onOp : undefined);

  const target = await targetOf(input);

  await patchSession((current) => ({
    calls: current.calls.map((entry) =>
      entry.id === callId
        ? { ...entry, target, status: result.ok ? "ok" : "error", ms: Date.now() - started, summary: result.ok ? result.summary : result.error }
        : entry
    )
  }));

  if (following && opIndex === 0) await pause(FOLLOW_CALL_MS);
  const presenceId = presenceIdOf(tool, input, result);

  if (presenceId) await recordAiCall(presenceId, {
    tool: clipLogText(tool),
    target: clipLogText(target),
    status: result.ok ? "ok" : "error",
    ms: Date.now() - started,
    at: started,
    summary: clipLogText(result.ok ? result.summary : result.error)
  }).catch(() => undefined);

  if (tool === "stop_follow" && result.ok) await patchSession({ following: false });

  if (session.mode === "cloud") await sendCloudResult(callId, result);
  else
    postNative({
      type: "AI_RESULT",
      ai: result.ok ? { callId, ok: true, summary: result.summary, data: result.data, image: result.image } : { callId, ok: false, error: result.error }
    });
};

const greet = async (client: string): Promise<void> => {
  const granted = (await loadGrants())[client];

  const cloud = await isCloud();

  if (granted) {
    if (!cloud) setScopes(granted);
    await patchSession({
      host: "live",
      client,
      scopes: granted,
      calls: []
    });
    return;
  }

  await patchSession({
    host: "authorize",
    client,
    scopes: NO_AI_SCOPES,
    calls: []
  });
};

const onResponse = (message: NativeResponse): void => {
  void isCloud().then((cloud) => (cloud ? undefined : onNativeMessage(message)));
};

const onNativeMessage = (message: NativeResponse): void => {
  switch (message.type) {
    case "CONNECTED":
      void readSession().then((session) => (session.host === "ready" ? undefined : startServer()));
      return;
    case "AI_STATE":
      void patchSession(message.ai.running ? { port: message.ai.port ?? DEFAULT_PORT } : { host: "ready", error: message.ai.error ?? "" });
      return;
    case "AI_CLIENT":
      void greet(message.ai.client);
      return;
    case "AI_CALL":
      void handleCall(message.ai.callId, message.ai.tool, message.ai.input);
  }
};

export const registerAiHost = (): void => {
  onNativeResponse(onResponse);
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === AI_CLOUD_ALARM) void resumeCloud();
  });
  void resumeCloud();
};