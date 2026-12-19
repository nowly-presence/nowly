import { extensionToken } from "@nowly/database/schema/account";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "@/app";
import { createRelay, OFFLINE_ERROR, relay as sharedRelay, TIMEOUT_ERROR } from "@/features/mcp-relay/service";
import { createTestDatabase, seedExtensionToken, seedUser, type TestDatabase } from "./database";
import { inject } from "./http";

const TOOLS = [
  {
    name: "get_started",
    description: "Guide",
    inputSchema: { type: "object" }
  }
];

const rpc = (method: string, params: unknown = {}, id: number | null = 1) => ({
  jsonrpc: "2.0",
  method,
  params,
  ...(id === null ? {} : { id })
});

describe("relay service", () => {
  const fast = {
    callTimeoutMs: 40,
    pollWaitMs: 30,
    offlineAfterMs: 1000,
    staleAfterMs: 60_000
  };
  const open = () => new AbortController().signal;

  it("refuses a call while the extension never polled", async () => {
    const relay = createRelay(fast);

    expect(await relay.call("a", "list_presences", {})).toEqual({
      ok: false,
      error: OFFLINE_ERROR
    });
  });

  it("delivers a call to the poll of the same user and returns its result", async () => {
    const relay = createRelay(fast);
    await relay.poll("a", TOOLS, open());

    const call = relay.call("a", "list_presences", { x: 1 });
    const [event] = await relay.poll("a", undefined, open());

    expect(event).toMatchObject({
      type: "call",
      tool: "list_presences",
      input: { x: 1 }
    });

    if (event?.type !== "call") throw new Error("expected a call");

    expect(
      relay.submit("a", event.callId, {
        ok: true,
        summary: "done"
      })
    ).toBe(true);
    expect(await call).toEqual({
      ok: true,
      summary: "done"
    });
  });

  it("tells a restarted extension which client was already connected", async () => {
    const relay = createRelay(fast);

    relay.hello("a", "Claude");

    expect(await relay.poll("a", TOOLS, open())).toEqual([
      {
        type: "hello",
        client: "Claude"
      }
    ]);
    expect(await relay.poll("a", TOOLS, open())).toEqual([
      {
        type: "hello",
        client: "Claude"
      }
    ]);
    expect(await relay.poll("b", TOOLS, open())).toEqual([]);
  });

  it("never lets another user answer or read a call", async () => {
    const relay = createRelay({
      ...fast,
      callTimeoutMs: 200
    });
    await relay.poll("a", TOOLS, open());
    await relay.poll("b", [], open());

    const call = relay.call("a", "list_presences", {});
    const [event] = await relay.poll("a", undefined, open());

    expect(await relay.poll("b", undefined, open())).toEqual([]);

    if (event?.type !== "call") throw new Error("expected a call");

    expect(
      relay.submit("b", event.callId, {
        ok: true,
        summary: "stolen"
      })
    ).toBe(false);
    expect(relay.toolsOf("b")).toEqual([]);
    expect(
      relay.submit("a", event.callId, {
        ok: false,
        error: "nope"
      })
    ).toBe(true);
    expect(await call).toEqual({
      ok: false,
      error: "nope"
    });
  });

  it("times out a call the extension never answers", async () => {
    const relay = createRelay(fast);
    await relay.poll("a", TOOLS, open());

    expect(await relay.call("a", "list_presences", {})).toEqual({
      ok: false,
      error: TIMEOUT_ERROR
    });
  });

  it("wakes a waiting poll as soon as a call arrives", async () => {
    const relay = createRelay({
      ...fast,
      pollWaitMs: 5000
    });
    await relay.poll("a", TOOLS, open());

    const waiting = relay.poll("a", undefined, open());
    const call = relay.call("a", "list_presences", {});
    const [event] = await waiting;

    expect(event?.type).toBe("call");
    relay.disconnect("a");
    expect(await call).toEqual({
      ok: false,
      error: OFFLINE_ERROR
    });
  });

  it("ends a poll when its request is aborted", async () => {
    const relay = createRelay({
      ...fast,
      pollWaitMs: 5000
    });
    const controller = new AbortController();
    const waiting = relay.poll("a", TOOLS, controller.signal);

    controller.abort();

    expect(await waiting).toEqual([]);
  });
});

describe("mcp routes", () => {
  let database: TestDatabase;
  let mcp: Record<string, string>;
  let sync: Record<string, string>;
  let otherMcp: Record<string, string>;
  const app = createApp();

  const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

  beforeAll(async () => {
    database = await createTestDatabase();
  });

  afterAll(async () => {
    await database.close();
  });

  beforeEach(async () => {
    await database.reset();
    sharedRelay.reset();
    await seedUser(database.db, "owner");
    await seedUser(database.db, "stranger");
    mcp = bearer(
      await seedExtensionToken({
        userId: "owner",
        scopes: ["mcp"]
      })
    );
    sync = bearer(
      await seedExtensionToken({
        userId: "owner",
        scopes: ["sync"]
      })
    );
    otherMcp = bearer(
      await seedExtensionToken({
        userId: "stranger",
        scopes: ["mcp"]
      })
    );
  });

  const post = (url: string, headers: Record<string, string>, payload: unknown) =>
    inject(app, {
      method: "POST",
      url,
      headers,
      payload
    });

  it("keeps the two token kinds apart", async () => {
    expect((await post("/mcp", {}, rpc("ping"))).statusCode).toBe(401);
    expect((await post("/mcp", sync, rpc("ping"))).statusCode).toBe(401);
    expect((await post("/mcp/relay/poll", mcp, {})).statusCode).toBe(401);
    expect((await post("/mcp/relay/result", mcp, {})).statusCode).toBe(401);
    expect((await post("/mcp", mcp, rpc("ping"))).statusCode).toBe(200);
  });

  it("answers initialize with instructions, tools/list from the uploaded catalog and a 202 for notifications", async () => {
    const init = (
      await post(
        "/mcp",
        mcp,
        rpc("initialize", {
          protocolVersion: "2025-03-26",
          clientInfo: { name: "Claude" }
        })
      )
    ).json();

    expect(init.result.protocolVersion).toBe("2025-03-26");
    expect(init.result.instructions).toContain("get_started");
    expect((await post("/mcp", mcp, rpc("tools/list"))).json().result.tools).toEqual([]);

    await post("/mcp/relay/poll", sync, { tools: TOOLS });

    expect((await post("/mcp", mcp, rpc("tools/list"))).json().result.tools).toEqual(TOOLS);
    expect((await post("/mcp", otherMcp, rpc("tools/list"))).json().result.tools).toEqual([]);
    expect((await post("/mcp", mcp, rpc("notifications/initialized", {}, null))).statusCode).toBe(202);
    expect((await post("/mcp", mcp, rpc("nope"))).json().error.code).toBe(-32601);
  });

  it("relays initialize and a tool call to the extension and back", async () => {
    await post("/mcp/relay/poll", sync, { tools: TOOLS });
    await post(
      "/mcp",
      mcp,
      rpc("initialize", {
        clientInfo: { name: "Claude" }
      })
    );

    const call = post(
      "/mcp",
      mcp,
      rpc("tools/call", {
        name: "list_presences",
        arguments: { a: 1 }
      })
    );
    type Event = {
      type: string;
      client?: string;
      callId?: string;
      tool?: string;
      input?: unknown;
    };
    const events: Event[] = [];

    while (!events.some((event) => event.type === "call"))
      events.push(
        ...(await post("/mcp/relay/poll", sync, {})).json<{
          events: Event[];
        }>().events
      );

    expect(events[0]).toEqual({
      type: "hello",
      client: "Claude"
    });
    expect(events[1]).toMatchObject({
      type: "call",
      tool: "list_presences",
      input: { a: 1 }
    });

    const sent = await post("/mcp/relay/result", sync, {
      callId: events[1]?.callId,
      result: {
        ok: true,
        summary: "2 drafts",
        data: [1, 2]
      }
    });

    expect(sent.statusCode).toBe(200);
    expect((await call).json().result).toEqual({
      content: [
        {
          type: "text",
          text: "2 drafts\n[1,2]"
        }
      ],
      isError: false
    });
    expect(
      (
        await post("/mcp/relay/result", sync, {
          callId: events[1]?.callId,
          result: {
            ok: true,
            summary: "again"
          }
        })
      ).statusCode
    ).toBe(404);
  });

  it("reports an offline extension as a tool error", async () => {
    const reply = (await post("/mcp", mcp, rpc("tools/call", { name: "list_presences" }))).json();

    expect(reply.result.isError).toBe(true);
    expect(reply.result.content[0].text).toBe(OFFLINE_ERROR);
  });

  it("rejects malformed relay bodies", async () => {
    expect((await post("/mcp/relay/result", sync, { callId: "x" })).statusCode).toBe(400);
    expect((await post("/mcp/relay/poll", sync, { tools: "no" })).statusCode).toBe(400);
  });

  it("mints one active mcp token per user, hashed, and revokes it", async () => {
    const first = (await post("/mcp/tokens", sync, {})).json<{
      token: string;
    }>().token;
    const second = (await post("/mcp/tokens", sync, {})).json<{
      token: string;
    }>().token;

    expect(first.startsWith("nxt_")).toBe(true);
    expect((await post("/mcp", bearer(first), rpc("ping"))).statusCode).toBe(401);
    expect((await post("/mcp", bearer(second), rpc("ping"))).statusCode).toBe(200);

    const rows = await database.db.select().from(extensionToken).where(eq(extensionToken.userId, "owner"));
    expect(rows.some((row) => row.tokenHash === second)).toBe(false);

    expect(
      (
        await inject(app, {
          method: "DELETE",
          url: "/mcp/tokens",
          headers: sync
        })
      ).statusCode
    ).toBe(200);
    expect((await post("/mcp", bearer(second), rpc("ping"))).statusCode).toBe(401);
    expect((await post("/mcp", mcp, rpc("ping"))).statusCode).toBe(401);
    expect((await post("/mcp", otherMcp, rpc("ping"))).statusCode).toBe(200);
  });
});