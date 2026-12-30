import type { AppEnv } from "@/context";
import { accountOf } from "@/features/account/extension-token.middleware";
import { requireCapability } from "@/features/admin/admin.middleware";
import { MINUTE_MS, rateLimit } from "@/middleware/rate-limit";
import { Hono, type Context } from "hono";
import { PresenceAnnouncementError } from "./errors";
import { listPublishedCodePresences, publishCodePresenceAnnouncementNow, renderCodePresenceAnnouncementImage, scheduleCodePresenceAnnouncement } from "./published.service";

const ANNOUNCEMENT_IMAGE_RATE_LIMIT = rateLimit({
  name: "presence-announcement-image",
  max: 10,
  windowMs: MINUTE_MS
});

const failure = (c: Context, error: unknown) => {
  if (error instanceof PresenceAnnouncementError) return c.json(
    {
      error: error.code,
      message: error.detail
    },
    error.status
  );

  throw error;
};

const slugOf = (c: Context): string => (c.req.param("slug") ?? "").trim().toLowerCase();

export const presenceAnnouncementRoutes = new Hono<AppEnv>()
  .get("/published", requireCapability("review"), async (c) => {
    c.header("Cache-Control", "no-store");
    return c.json({ items: await listPublishedCodePresences() });
  })
  .post("/:slug/schedule", requireCapability("publish"), async (c) => {
    try {
      return c.json(
        await scheduleCodePresenceAnnouncement({
          slug: slugOf(c),
          actor: {
            kind: "user",
            userId: accountOf(c).userId
          }
        })
      );
    } catch (error) {
      return failure(c, error);
    }
  })
  .post("/:slug/publish-now", requireCapability("publish"), async (c) => {
    try {
      return c.json(
        await publishCodePresenceAnnouncementNow({
          slug: slugOf(c),
          actor: {
            kind: "user",
            userId: accountOf(c).userId
          }
        })
      );
    } catch (error) {
      return failure(c, error);
    }
  })
  .get("/:slug/image", requireCapability("publish"), ANNOUNCEMENT_IMAGE_RATE_LIMIT, async (c) => {
    try {
      const image = await renderCodePresenceAnnouncementImage(slugOf(c));

      if (!image) return c.json({ error: "ANNOUNCEMENT_IMAGE_UNAVAILABLE" }, 404);

      c.header("Cache-Control", "no-store");
      return c.body(new Uint8Array(image), 200, { "Content-Type": "image/png" });
    } catch (error) {
      return failure(c, error);
    }
  });