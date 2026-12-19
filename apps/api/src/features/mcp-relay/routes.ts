import type { AppEnv } from "@/context";
import { accountOf, requireExtensionToken } from "@/features/account/extension-token.middleware";
import { limitBody } from "@/middleware/body-limit";
import { MINUTE_MS, rateLimit } from "@/middleware/rate-limit";
import { jsonBody } from "@/shared/request-body";
import { Hono } from "hono";
import { handleRpc } from "./protocol";
import { PollBodySchema, RELAY_BODY_LIMIT, ResultBodySchema } from "./schemas";
import { relay } from "./service";
import { issueMcpToken, revokeMcpTokens } from "./tokens.service";

const CALLS_PER_MINUTE = 60;
const POLLS_PER_MINUTE = 20;
const RESULTS_PER_MINUTE = 120;
const TOKENS_PER_MINUTE = 10;

const byUser = (c: Parameters<typeof accountOf>[0]) => accountOf(c).userId;

export const mcpRelayRoutes = new Hono<AppEnv>()
  .post(
    "/",
    requireExtensionToken("mcp"),
    rateLimit({
      name: "mcp-call",
      max: CALLS_PER_MINUTE,
      windowMs: MINUTE_MS,
      key: byUser
    }),
    async (c) => {
      const response = await handleRpc(accountOf(c).userId, await jsonBody(c));

      c.header("Cache-Control", "no-store");
      return response ? c.json(response) : c.body(null, 202);
    }
  )
  .get("/", (c) => c.body(null, 405, { Allow: "POST" }))
  .post(
    "/relay/poll",
    requireExtensionToken("sync"),
    rateLimit({
      name: "mcp-poll",
      max: POLLS_PER_MINUTE,
      windowMs: MINUTE_MS,
      key: byUser
    }),
    limitBody(RELAY_BODY_LIMIT),
    async (c) => {
      const body = PollBodySchema.safeParse((await jsonBody(c)) ?? {});

      if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

      c.header("Cache-Control", "no-store");
      const userId = accountOf(c).userId;
      const events = await relay.poll(userId, body.data.tools, c.req.raw.signal);

      return c.json({
        events,
        needsTools: relay.toolsOf(userId).length === 0
      });
    }
  )
  .post(
    "/relay/result",
    requireExtensionToken("sync"),
    rateLimit({
      name: "mcp-result",
      max: RESULTS_PER_MINUTE,
      windowMs: MINUTE_MS,
      key: byUser
    }),
    limitBody(RELAY_BODY_LIMIT),
    async (c) => {
      const body = ResultBodySchema.safeParse(await jsonBody(c));

      if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

      return relay.submit(accountOf(c).userId, body.data.callId, body.data.result)
        ? c.json({ ok: true })
        : c.json({ error: "CALL_NOT_FOUND" }, 404);
    }
  )
  .post("/relay/disconnect", requireExtensionToken("sync"), (c) => {
    relay.disconnect(accountOf(c).userId);
    return c.json({ ok: true });
  })
  .post(
    "/tokens",
    requireExtensionToken("sync"),
    rateLimit({
      name: "mcp-token",
      max: TOKENS_PER_MINUTE,
      windowMs: MINUTE_MS,
      key: byUser
    }),
    async (c) => {
      const { token, expiresAt } = await issueMcpToken(accountOf(c).userId);

      c.header("Cache-Control", "no-store");
      return c.json({
        token,
        expiresAt: expiresAt.getTime()
      });
    }
  )
  .delete("/tokens", requireExtensionToken("sync"), async (c) => {
    await revokeMcpTokens(accountOf(c).userId);
    return c.json({ ok: true });
  });