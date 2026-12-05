import type { AppEnv } from "@/context";
import { hasDatabase } from "@/db/client";
import { requireSecretOrCapability } from "@/features/admin/admin.middleware";
import { MINUTE_MS, rateLimit } from "@/middleware/rate-limit";
import { jsonBody } from "@/shared/request-body";
import { featureFlagInputSchema } from "@nowly/shared/feature-flags";
import { Hono } from "hono";
import { createFlag, deleteFlag, listFlags, publicFlags, publishFlag, updateFlag } from "@/features/feature-flags/feature-flags.service";

// No query, no identity: the same list for everyone. Fail open on "nothing shown": no database means no flag is on.
export const featureFlagsRoutes = new Hono<AppEnv>().get(
  "/flags",
  rateLimit({
    name: "feature-flags",
    max: 60,
    windowMs: MINUTE_MS
  }),
  async (c) => {
    c.header("Cache-Control", "public, max-age=60");

    return c.json(hasDatabase() ? await publicFlags() : { flags: {} });
  }
);

export const featureFlagsAdminRoutes = new Hono<AppEnv>()
  .use(
    rateLimit({
      name: "feature-flags-admin",
      max: 120,
      windowMs: MINUTE_MS
    })
  )
  .use(requireSecretOrCapability("manage"))
  .use(async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  })
  .get("/", async (c) => c.json({ flags: await listFlags() }))
  .post("/", async (c) => {
    const body = featureFlagInputSchema.safeParse(await jsonBody(c));

    return body.success
      ? c.json({ flag: await createFlag(c.get("actor"), body.data) }, 201)
      : c.json({ error: "INVALID_FLAG" }, 400);
  })
  .patch("/:id", async (c) => {
    const body = featureFlagInputSchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_FLAG" }, 400);

    const flag = await updateFlag(c.get("actor"), c.req.param("id"), body.data);
    return flag ? c.json({ flag }) : c.json({ error: "NOT_FOUND_OR_PUBLISHED" }, 404);
  })
  .post("/:id/publish", async (c) => {
    const flag = await publishFlag(c.get("actor"), c.req.param("id"));
    return flag ? c.json({ flag }) : c.json({ error: "CANNOT_PUBLISH" }, 409);
  })
  .delete("/:id", async (c) =>
    (await deleteFlag(c.get("actor"), c.req.param("id")))
      ? c.json({ ok: true })
      : c.json({ error: "NOT_FOUND" }, 404)
  );