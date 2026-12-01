import { serverEnv } from "@nowly/env/server";
import type { Context, MiddlewareHandler } from "hono";
import { createHash, timingSafeEqual } from "node:crypto";

const isProduction = (): boolean => process.env.NODE_ENV === "production";

const adminSecret = (): string | undefined => serverEnv.API_SECRET_KEY ?? process.env.API_SECRET_KEY;

const digest = (value: string): Buffer => createHash("sha256").update(value, "utf8").digest();

const bearsSecret = (c: Context, secret: string): boolean => timingSafeEqual(digest(c.req.header("authorization") ?? ""), digest(`Bearer ${secret}`));

export const hasAdminAuth = (c: Context): boolean => {
  const secret = adminSecret();

  if (!secret) return false;

  return bearsSecret(c, secret);
};

export const requireSecret =
  (secretOf: () => string | undefined, missingError: string): MiddlewareHandler =>
  async (c, next) => {
    const secret = secretOf();

    if (!secret && isProduction()) return c.json({ error: missingError }, 500);

    if (secret && !bearsSecret(c, secret)) return c.json({ error: "UNAUTHORIZED" }, 401);

    await next();
  };

export const requireAuth = requireSecret(adminSecret, "API_SECRET_MISSING");