import type { AppEnv } from "@/context";
import { requireSecretOrCapability } from "@/features/admin/admin.middleware";
import { MINUTE_MS, rateLimit } from "@/middleware/rate-limit";
import { Hono } from "hono";
import { z } from "zod";
import { eventProperties, eventSeries, eventTotals, propertyValues, StatsUnavailableError } from "@/features/stats/stats.service";

const name = z.string().regex(/^[a-z0-9_]{1,64}$/);
const base = {
  site: z.enum(["web", "extension"]).default("extension"),
  days: z.coerce.number().int().min(1).max(365).default(30)
};
const totalsQuery = z.strictObject(base);
const seriesQuery = z.strictObject({
  ...base,
  event: name
});
const valuesQuery = z.strictObject({
  ...base,
  event: name,
  property: name
});

const unavailable = (error: unknown) => ({ error: error instanceof StatsUnavailableError ? "STATS_UNAVAILABLE" : "STATS_FAILED" });

export const statsAdminRoutes = new Hono<AppEnv>()
  .use(
    rateLimit({
      name: "stats-admin",
      max: 120,
      windowMs: MINUTE_MS
    })
  )
  .use(requireSecretOrCapability("manage"))
  .use(async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  })
  .get("/events", async (c) => {
    const query = totalsQuery.safeParse(c.req.query());

    if (!query.success) return c.json({ error: "INVALID_QUERY" }, 400);

    try {
      const [events, properties] = await Promise.all([
        eventTotals(query.data.site, query.data.days),
        eventProperties(query.data.site, query.data.days)
      ]);
      return c.json({ events, properties });
    } catch (error) {
      return c.json(unavailable(error), 503);
    }
  })
  .get("/series", async (c) => {
    const query = seriesQuery.safeParse(c.req.query());

    if (!query.success) return c.json({ error: "INVALID_QUERY" }, 400);

    try {
      return c.json({ series: await eventSeries(query.data.site, query.data.days, query.data.event) });
    } catch (error) {
      return c.json(unavailable(error), 503);
    }
  })
  .get("/values", async (c) => {
    const query = valuesQuery.safeParse(c.req.query());

    if (!query.success) return c.json({ error: "INVALID_QUERY" }, 400);

    try {
      return c.json({ values: await propertyValues(query.data.site, query.data.days, query.data.event, query.data.property) });
    } catch (error) {
      return c.json(unavailable(error), 503);
    }
  });