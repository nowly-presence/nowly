import type { AppEnv } from "@/context";
import { accountOf, requireTokenOrSession } from "@/features/account/extension-token.middleware";
import { requireSecretOrCapability } from "@/features/admin/admin.middleware";
import { clientVersion } from "@/features/cosmetics/client-version";
import { MINUTE_MS, rateLimit } from "@/middleware/rate-limit";
import { jsonBody } from "@/shared/request-body";
import { RedeemBodySchema, RedeemCodeCreateSchema, RedeemCodeUpdateSchema } from "@nowly/shared/redeem-codes";
import { Hono, type Context } from "hono";
import { createCode, deleteCode, listCodes, redeemCodeFor, updateCode } from "@/features/redeem-codes/redeem-codes.service";

const ATTEMPT_WINDOW_MS = 10 * MINUTE_MS;
const MAX_FAILURES = 5;

const failures = new Map<
  string,
  {
    count: number;
    resetAt: number;
  }
>();

const lockedOut = (userId: string, now: number): number => {
  const entry = failures.get(userId);

  if (!entry || entry.resetAt <= now) return 0;

  return entry.count >= MAX_FAILURES ? entry.resetAt - now : 0;
};

const recordFailure = (userId: string, now: number): void => {
  const entry = failures.get(userId);
  const live = entry && entry.resetAt > now ? entry : { count: 0, resetAt: now + ATTEMPT_WINDOW_MS };
  live.count += 1;
  failures.set(userId, live);
};

export const resetRedeemFailures = (): void => {
  failures.clear();
};

const invalidCode = (c: Context) => c.json({ error: "INVALID_CODE" }, 400);

export const redeemRoutes = new Hono<AppEnv>().use(clientVersion).post(
  "/redeem",
  rateLimit({
    name: "cosmetic-redeem-ip",
    max: 30,
    windowMs: ATTEMPT_WINDOW_MS
  }),
  requireTokenOrSession,
  rateLimit({
    name: "cosmetic-redeem-user",
    max: 10,
    windowMs: ATTEMPT_WINDOW_MS,
    key: (c) => accountOf(c as Context<AppEnv>).userId
  }),
  async (c) => {
    const account = accountOf(c);

    if (account.tokenId && !account.scopes.includes("sync")) return c.json({ error: "UNAUTHORIZED" }, 401);

    const now = Date.now();
    const wait = lockedOut(account.userId, now);

    c.header("Cache-Control", "no-store");

    if (wait > 0) {
      c.header("Retry-After", String(Math.ceil(wait / 1000)));
      return c.json({ error: "RATE_LIMITED" }, 429);
    }

    const body = RedeemBodySchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

    const result = await redeemCodeFor(account.userId, body.data.code, new Date(now));

    if (result.ok) {
      failures.delete(account.userId);
      return c.json({ items: result.items });
    }

    if (result.error === "REDEEM_UNAVAILABLE") return c.json({ error: "REDEEM_UNAVAILABLE" }, 503);

    recordFailure(account.userId, now);
    return invalidCode(c);
  }
);

const notFound = (c: Context) => c.json({ error: "NOT_FOUND" }, 404);

const invalid = (
  c: Context,
  error: {
    issues: {
      path: PropertyKey[];
      message: string;
    }[];
  }
) =>
  c.json(
    {
      error: "INVALID_REDEEM_CODE",
      issues: error.issues.slice(0, 5).map(({ path, message }) => ({
        path: path.join("."),
        message
      }))
    },
    400
  );

export const redeemCodesAdminRoutes = new Hono<AppEnv>()
  .use(
    rateLimit({
      name: "redeem-codes-admin",
      max: 120,
      windowMs: MINUTE_MS
    })
  )
  .use(requireSecretOrCapability("manage"))
  .use(async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  })
  .get("/", async (c) => c.json({ codes: await listCodes() }))
  .post("/", async (c) => {
    const body = RedeemCodeCreateSchema.safeParse(await jsonBody(c));

    if (!body.success) return invalid(c, body.error);

    const result = await createCode(c.get("actor"), body.data);

    if (result.ok) return c.json(
      {
        code: result.code,
        entry: result.entry
      },
      201
    );

    if (result.error === "REDEEM_UNAVAILABLE") return c.json({ error: result.error }, 503);

    return c.json({ error: result.error }, result.error === "CODE_TAKEN" ? 409 : 400);
  })
  .patch("/:id", async (c) => {
    const body = RedeemCodeUpdateSchema.safeParse(await jsonBody(c));

    if (!body.success) return invalid(c, body.error);

    const result = await updateCode(c.get("actor"), c.req.param("id"), body.data);

    if (result.ok) return c.json({ entry: result.entry });

    return result.error === "NOT_FOUND" ? notFound(c) : c.json({ error: result.error }, 400);
  })
  .delete("/:id", async (c) => ((await deleteCode(c.get("actor"), c.req.param("id"))) ? c.json({ ok: true }) : notFound(c)));