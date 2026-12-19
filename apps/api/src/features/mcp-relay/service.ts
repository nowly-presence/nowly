import { randomUUID } from "node:crypto";

export type RelayTool = {
  name: string;
  description: string;
  inputSchema: unknown;
};

export type RelayEvent = {
  type: "hello";
  client: string;
} | {
  type: "call";
  callId: string;
  tool: string;
  input: unknown;
};

export type RelayResult = {
  ok: true;
  summary: string;
  data?: unknown;
  image?: string;
} | {
  ok: false;
  error: string;
};

type Pending = {
  resolve: (result: RelayResult) => void;
  timer: ReturnType<typeof setTimeout>;
};

type Channel = {
  queue: RelayEvent[];
  wake: (() => void) | null;
  tools: RelayTool[];
  seenAt: number;
  pending: Map<string, Pending>;
};

export type RelayOptions = {
  callTimeoutMs: number;
  pollWaitMs: number;
  offlineAfterMs: number;
  staleAfterMs: number;
};

export const DEFAULT_RELAY_OPTIONS: RelayOptions = {
  callTimeoutMs: 2 * 60_000,
  pollWaitMs: 25_000,
  offlineAfterMs: 60_000,
  staleAfterMs: 10 * 60_000
};

export const OFFLINE_ERROR = "The Nowly extension is not connected. Open Create with AI in the extension and start the cloud connection.";
export const TIMEOUT_ERROR = "The Nowly extension did not answer in time.";

export const createRelay = (options: RelayOptions = DEFAULT_RELAY_OPTIONS) => {
  const channels = new Map<string, Channel>();
  const clients = new Map<string, string>();

  const sweep = (now: number): void => {
    for (const [userId, channel] of channels) if (channel.pending.size === 0 && now - channel.seenAt > options.staleAfterMs) channels.delete(userId);
  };

  const channelOf = (userId: string): Channel => {
    const now = Date.now();
    sweep(now);
    const existing = channels.get(userId);

    if (existing) return existing;

    const created: Channel = {
      queue: [],
      wake: null,
      tools: [],
      seenAt: now,
      pending: new Map()
    };
    channels.set(userId, created);
    return created;
  };

  const push = (channel: Channel, event: RelayEvent): void => {
    channel.queue.push(event);
    channel.wake?.();
  };

  const isOnline = (userId: string): boolean => {
    const channel = channels.get(userId);
    return !!channel && Date.now() - channel.seenAt < options.offlineAfterMs;
  };

  const poll = async (userId: string, tools: RelayTool[] | undefined, signal: AbortSignal): Promise<RelayEvent[]> => {
    const channel = channelOf(userId);
    channel.seenAt = Date.now();

    if (tools?.length) {
      channel.tools = tools;
      const client = clients.get(userId);

      if (client && !channel.queue.some((event) => event.type === "hello")) push(channel, {
        type: "hello",
        client
      });
    }

    channel.wake?.();

    if (channel.queue.length === 0 && !tools?.length) {
      await new Promise<void>((resolve) => {
        const finish = () => {
          clearTimeout(timer);
          signal.removeEventListener("abort", finish);

          if (channel.wake === finish) channel.wake = null;

          resolve();
        };
        const timer = setTimeout(finish, options.pollWaitMs);
        channel.wake = finish;
        signal.addEventListener("abort", finish);
      });
    }

    channel.seenAt = Date.now();
    return channel.queue.splice(0);
  };

  const hello = (userId: string, client: string): void => {
    clients.set(userId, client);
    push(channelOf(userId), {
      type: "hello",
      client
    });
  };

  const toolsOf = (userId: string): RelayTool[] => channels.get(userId)?.tools ?? [];

  const call = (userId: string, tool: string, input: unknown): Promise<RelayResult> => {
    if (!isOnline(userId)) return Promise.resolve({
      ok: false,
      error: OFFLINE_ERROR
    });

    const channel = channelOf(userId);
    const callId = randomUUID();

    return new Promise<RelayResult>((resolve) => {
      const timer = setTimeout(() => {
        channel.pending.delete(callId);
        resolve({
          ok: false,
          error: TIMEOUT_ERROR
        });
      }, options.callTimeoutMs);

      channel.pending.set(callId, { resolve, timer });
      push(channel, {
        type: "call",
        callId,
        tool,
        input
      });
    });
  };

  const submit = (userId: string, callId: string, result: RelayResult): boolean => {
    const channel = channels.get(userId);
    const pending = channel?.pending.get(callId);

    if (!channel || !pending) return false;

    clearTimeout(pending.timer);
    channel.pending.delete(callId);
    pending.resolve(result);
    return true;
  };

  const disconnect = (userId: string): void => {
    const channel = channels.get(userId);

    if (!channel) return;

    for (const [callId, pending] of channel.pending) {
      clearTimeout(pending.timer);
      pending.resolve({
        ok: false,
        error: OFFLINE_ERROR
      });
      channel.pending.delete(callId);
    }

    channel.seenAt = 0;
    channel.queue = [];
  };

  const reset = (): void => {
    for (const userId of [...channels.keys()]) disconnect(userId);

    channels.clear();
  };

  return { poll, hello, toolsOf, call, submit, disconnect, isOnline, reset };
};

export const relay = createRelay();