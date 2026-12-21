import { AI_CALLS_MAX, AI_SESSION_KEY, emptyAiSession, NO_AI_SCOPES, normalizeAiSession, type AiCall, type AiHostState, type AiSession } from "@/shared/builder/session";
import type { MockHandlers } from "@/preview/mock-handlers";

const CONNECT_DELAY_MS = 2200;
const TICK_MS = 2800;
const RUNNING_MS = 1100;
const SEED_COUNT = 9;
const SEED_GAP_MS = 4200;
const PREVIEW_PORT = 47821;
const PREVIEW_URL = "https://api.nowly.me/mcp";
const PREVIEW_TOKEN = "nwl_9f3c1a7e52d84b06";

type ScriptedCall = Pick<AiCall, "tool" | "target" | "summary" | "ms"> & {
  fails?: boolean;
};

const SCRIPT: ScriptedCall[] = [
  {
    tool: "list_presences",
    target: "",
    summary: "3 drafts",
    ms: 12
  },
  {
    tool: "create_presence",
    target: "Crunchyroll",
    summary: "Crunchyroll",
    ms: 31
  },
  {
    tool: "set_color",
    target: "Crunchyroll",
    summary: "#f47521",
    ms: 9
  },
  {
    tool: "set_domains",
    target: "Crunchyroll",
    summary: "crunchyroll.com",
    ms: 11
  },
  {
    tool: "set_description",
    target: "Crunchyroll",
    summary: "en-US, 38 characters",
    ms: 14
  },
  {
    tool: "add_page",
    target: "Crunchyroll",
    summary: "Watch, startsWith /watch/",
    ms: 22
  },
  {
    tool: "inspect_page",
    target: "",
    summary: "page outline",
    ms: 148
  },
  {
    tool: "pick_element",
    target: "",
    summary: "h1.title read as text",
    ms: 64
  },
  {
    tool: "add_variable_from_element",
    target: "Crunchyroll",
    summary: "{title}",
    ms: 18
  },
  {
    tool: "pick_element",
    target: "",
    summary: 'Nothing found for ".episode-label".',
    ms: 71,
    fails: true
  },
  {
    tool: "add_variable_from_meta",
    target: "Crunchyroll",
    summary: "{poster}",
    ms: 16
  },
  {
    tool: "set_page_details",
    target: "Crunchyroll",
    summary: "{title}",
    ms: 10
  },
  {
    tool: "validate_presence",
    target: "Crunchyroll",
    summary: "0 issues",
    ms: 26
  }
];

const params = new URLSearchParams(window.location.search);
const HOSTS: AiHostState[] = ["ready", "waiting", "authorize", "live"];
const initialHost = HOSTS.find((value) => value === params.get("ai")) ?? "ready";

let cursor = SEED_COUNT;
let timer: ReturnType<typeof setInterval> | undefined;

const read = async (): Promise<AiSession> => normalizeAiSession((await chrome.storage.session.get(AI_SESSION_KEY))[AI_SESSION_KEY]);

const write = async (change: Partial<AiSession> | ((current: AiSession) => Partial<AiSession>)): Promise<void> => {
  const current = await read();
  await chrome.storage.session.set({
    [AI_SESSION_KEY]: { ...current, ...(typeof change === "function" ? change(current) : change) }
  });
};

const makeCall = (index: number, at: number, status: AiCall["status"]): AiCall => {
  const entry = SCRIPT[index % SCRIPT.length];
  return {
    id: `m${index}`,
    tool: entry.tool,
    target: entry.target,
    summary: entry.summary,
    status,
    ms: entry.ms,
    at
  };
};

const seedCalls = (): AiCall[] => {
  const now = Date.now();
  return Array.from({ length: SEED_COUNT }, (_, index) =>
    makeCall(index, now - (SEED_COUNT - index) * SEED_GAP_MS, SCRIPT[index].fails ? "error" : "ok")
  ).reverse();
};

const stopTicking = () => {
  clearInterval(timer);
  timer = undefined;
};

const startTicking = () => {
  stopTicking();
  timer = setInterval(() => {
    const index = cursor;
    cursor += 1;
    void write((current) => ({
      calls: [
        makeCall(index, Date.now(), "running"),
        ...current.calls
      ].slice(0, AI_CALLS_MAX)
    }));
    setTimeout(() => {
      void write((current) => ({
        calls: current.calls.map((call) => (call.id === `m${index}` ? { ...call, status: SCRIPT[index % SCRIPT.length].fails ? "error" : "ok" } : call))
      }));
    }, RUNNING_MS);
  }, TICK_MS);
};

const goLive = async (scopes = {
  list: true,
  edit: true,
  page: false
}): Promise<void> => {
  cursor = SEED_COUNT;
  await write({
    host: "live",
    scopes,
    calls: seedCalls()
  });
  startTicking();
};

const seed = async (): Promise<void> => {
  await write({
    ...emptyAiSession(),
    host: initialHost,
    following: params.get("follow") === "1",
    client: "Claude Code",
    port: PREVIEW_PORT,
    token: PREVIEW_TOKEN
  });

  if (initialHost === "live") await goLive();
};

export const createMockAiHandlers = (): MockHandlers => {
  setTimeout(() => void seed(), 0);

  return {
    AI_COMMAND: async ({ command, scopes, following, mode }) => {
      if (command === "mode") await write({ mode: mode === "local" ? "local" : "cloud" });

      if (command === "start") {
        await write({
          ...emptyAiSession(),
          mode: (await read()).mode,
          host: "waiting",
          port: PREVIEW_PORT,
          url: PREVIEW_URL,
          token: PREVIEW_TOKEN
        });
        setTimeout(
          () =>
            void write({
              host: "authorize",
              client: "Claude Code"
            }),
          CONNECT_DELAY_MS
        );
      }

      if (command === "stop") {
        stopTicking();
        await write({
          ...emptyAiSession(),
          mode: (await read()).mode,
          token: PREVIEW_TOKEN
        });
      }

      if (command === "allow") await goLive(scopes);

      if (command === "deny") await write({
        host: "waiting",
        client: "",
        scopes: NO_AI_SCOPES
      });

      if (command === "revoke") {
        stopTicking();
        await write({
          host: "waiting",
          client: "",
          following: false,
          scopes: NO_AI_SCOPES,
          calls: []
        });
      }

      if (command === "follow") await write({ following: following === true });
    }
  };
};