import type { CreatorStep } from "@nowly/presence-creator/creator-types";

export const AI_SESSION_KEY = "aiSession";

export const AI_SERVER_KEY = "aiServer";

export const AI_CALLS_MAX = 60;

export type AiHostState = "unsupported" | "ready" | "waiting" | "authorize" | "live";

export type AiCallStatus = "running" | "ok" | "error";

export type AiMode = "cloud" | "local";

export type AiScopeId = "list" | "edit" | "page";

export type AiScopes = Record<AiScopeId, boolean>;

export type AiCall = {
  id: string;
  tool: string;
  target: string;
  summary: string;
  status: AiCallStatus;
  ms: number;
  at: number;
  presenceId?: string;
  step?: CreatorStep;
  page?: string;
};

export type AiSession = {
  mode: AiMode;
  host: AiHostState;
  following: boolean;
  client: string;
  port: number;
  url: string;
  token: string;
  error: string;
  scopes: AiScopes;
  calls: AiCall[];
};

export type AiCommand = {
  command: "start" | "stop" | "allow" | "deny" | "revoke" | "follow" | "mode" | "resetToken";
  scopes?: AiScopes;
  following?: boolean;
  mode?: AiMode;
};

export const NO_AI_SCOPES: AiScopes = {
  list: false,
  edit: false,
  page: false
};

export const emptyAiSession = (): AiSession => ({
  mode: "cloud",
  host: "ready",
  following: false,
  client: "",
  port: 0,
  url: "",
  token: "",
  error: "",
  scopes: NO_AI_SCOPES,
  calls: []
});

export const normalizeAiSession = (value: unknown): AiSession => {
  const stored = value && typeof value === "object" ? (value as Partial<AiSession>) : {};
  return { ...emptyAiSession(), ...stored };
};