import { relay, type RelayResult } from "./service";

const LATEST_PROTOCOL = "2025-06-18";
const SUPPORTED_PROTOCOLS = [LATEST_PROTOCOL, "2025-03-26", "2024-11-05"];
const SERVER_NAME = "nowly";
const SERVER_VERSION = "cloud";
const DEFAULT_CLIENT = "MCP client";
const CODE_METHOD = -32601;
const CODE_PARAMS = -32602;
const CODE_REQUEST = -32600;

const INSTRUCTIONS =
  "Nowly builds Discord Rich Presence drafts in the user's Presence creator. Call get_started first: it explains the tools and the workflow. Use open_page to visit the real site before writing selectors.";

type RpcId = string | number | null;

export type RpcResponse = {
  jsonrpc: "2.0";
  id: RpcId;
  result?: unknown;
  error?: {
    code: number;
    message: string;
  };
};

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const failure = (id: RpcId, code: number, message: string): RpcResponse => ({
  jsonrpc: "2.0",
  id,
  error: { code, message }
});

const success = (id: RpcId, result: unknown): RpcResponse => ({
  jsonrpc: "2.0",
  id,
  result
});

const textResult = (text: string, failed: boolean, image?: string) => ({
  content: [
    {
      type: "text",
      text
    },
    ...(image
      ? [
          {
            type: "image",
            data: image,
            mimeType: "image/jpeg"
          }
        ]
      : [])
  ],
  isError: failed
});

const toText = (result: RelayResult): ReturnType<typeof textResult> => {
  if (!result.ok) return textResult(result.error, true);

  const data = result.data === undefined || result.data === null ? "" : `\n${JSON.stringify(result.data)}`;
  return textResult(`${result.summary}${data}`, false, result.image);
};

const initialize = (userId: string, id: RpcId, params: Record<string, unknown>): RpcResponse => {
  const requested = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
  const name = record(params.clientInfo).name;
  const client = typeof name === "string" && name.trim() ? name.trim().slice(0, 80) : DEFAULT_CLIENT;
  relay.hello(userId, client);

  return success(id, {
    protocolVersion: SUPPORTED_PROTOCOLS.includes(requested) ? requested : LATEST_PROTOCOL,
    capabilities: {
      tools: { listChanged: false }
    },
    serverInfo: {
      name: SERVER_NAME,
      version: SERVER_VERSION
    },
    instructions: INSTRUCTIONS
  });
};

const callTool = async (userId: string, id: RpcId, params: Record<string, unknown>): Promise<RpcResponse> => {
  if (typeof params.name !== "string" || !params.name) return failure(id, CODE_PARAMS, "name is required");

  return success(id, toText(await relay.call(userId, params.name, params.arguments ?? {})));
};

export const handleRpc = async (userId: string, body: unknown): Promise<RpcResponse | null> => {
  const request = record(body);
  const hasId = "id" in request;
  const id: RpcId = typeof request.id === "string" || typeof request.id === "number" ? request.id : null;

  if (typeof request.method !== "string") return hasId ? failure(id, CODE_REQUEST, "invalid request") : null;

  if (!hasId) return null;

  const params = record(request.params);

  switch (request.method) {
    case "initialize":
      return initialize(userId, id, params);
    case "ping":
      return success(id, {});
    case "tools/list":
      return success(id, { tools: relay.toolsOf(userId) });
    case "tools/call":
      return callTool(userId, id, params);
    default:
      return failure(id, CODE_METHOD, "method not found");
  }
};