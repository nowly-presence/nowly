import type { AppEnv } from "@/context";
import { accountOf } from "@/features/account/extension-token.middleware";
import { requireCapability } from "@/features/admin/admin.middleware";
import { jsonBody } from "@/shared/request-body";
import { Hono } from "hono";
import { z } from "zod";
import { removePushSubscription, savePushSubscription, pushPublicKey } from "./notification.push";
import { listStaffNotifications, markAllStaffNotificationsRead, markStaffNotificationRead } from "./notification.service";

const PushSubscriptionSchema = z.strictObject({
  endpoint: z.string().url().max(2048),
  keys: z.strictObject({
    p256dh: z.string().min(1).max(512),
    auth: z.string().min(1).max(512)
  }),
  locale: z.string().max(16).optional()
});
const UnsubscribeSchema = z.strictObject({ endpoint: z.string().url().max(2048) });

export const notificationRoutes = new Hono<AppEnv>()
  .get("/", requireCapability("review"), async (c) => {
    c.header("Cache-Control", "no-store");
    return c.json(await listStaffNotifications(accountOf(c).userId));
  })
  .post("/read-all", requireCapability("review"), async (c) => c.json({ updated: await markAllStaffNotificationsRead(accountOf(c).userId) }))
  .post("/:id/read", requireCapability("review"), async (c) => {
    const notification = await markStaffNotificationRead(accountOf(c).userId, c.req.param("id"));

    if (!notification) return c.json({ error: "NOTIFICATION_NOT_FOUND" }, 404);

    return c.json({ notification });
  })
  .get("/push/key", requireCapability("review"), async (c) => {
    c.header("Cache-Control", "no-store");
    return c.json({ publicKey: pushPublicKey() });
  })
  .post("/push/subscribe", requireCapability("review"), async (c) => {
    const body = PushSubscriptionSchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

    await savePushSubscription(accountOf(c).userId, body.data);
    return c.json({ ok: true });
  })
  .delete("/push/subscribe", requireCapability("review"), async (c) => {
    const body = UnsubscribeSchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

    await removePushSubscription(accountOf(c).userId, body.data.endpoint);
    return c.json({ ok: true });
  });