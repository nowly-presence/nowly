import { user } from "@nowly/database/schema/auth";
import { pushSubscription, staffNotification } from "@nowly/database/schema/notification";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDatabase, seedExtensionToken, seedUser, type TestDatabase } from "./database";
import { inject, mount } from "./http";

const push = vi.hoisted(() => ({ sendNotification: vi.fn(async () => undefined) }));

vi.mock("web-push", () => ({
  default: { sendNotification: push.sendNotification }
}));

const MODERATOR = "moderator-1";
const ADMIN = "admin-1";
const MEMBER = "member-1";
const ENDPOINT = "https://push.example/subscription-1";

let database: TestDatabase;
let moderator: Record<string, string>;
let admin: Record<string, string>;
let member: Record<string, string>;

const app = async () => {
  const { notificationRoutes } = await import("@/features/notifications/notifications.routes");
  return mount("/admin/notifications", notificationRoutes);
};

const call = async (method: string, url: string, headers: Record<string, string>, payload?: unknown) => inject(await app(), { method, url, headers, payload });

beforeAll(async () => {
  database = await createTestDatabase();
});
afterAll(async () => {
  await database.close();
});
beforeEach(async () => {
  await database.reset();
  push.sendNotification.mockReset();
  push.sendNotification.mockResolvedValue(undefined);

  for (const id of [MODERATOR, ADMIN, MEMBER]) await seedUser(database.db, id);

  await database.db.update(user).set({ role: "moderator" }).where(eq(user.id, MODERATOR));
  await database.db.update(user).set({ role: "admin" }).where(eq(user.id, ADMIN));
  moderator = {
    authorization: `Bearer ${await seedExtensionToken({
      userId: MODERATOR,
      scopes: ["admin"]
    })}`
  };
  admin = {
    authorization: `Bearer ${await seedExtensionToken({
      userId: ADMIN,
      scopes: ["admin"]
    })}`
  };
  member = {
    authorization: `Bearer ${await seedExtensionToken({
      userId: MEMBER,
      scopes: ["sync"]
    })}`
  };
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("staff notifications", { timeout: 20_000 }, () => {
  it("records, lists and marks notifications per staff member", async () => {
    const { recordStaffNotifications } = await import("@/features/notifications/notification.service");

    const delivered = await recordStaffNotifications(database.db, {
      kind: "submission_submitted",
      targetId: "submission-1",
      subject: "Demo",
      actorName: "Alice",
      details: { submissionKind: "create" }
    });

    expect(delivered.map((entry) => entry.userId).sort()).toEqual([ADMIN, MODERATOR].sort());

    const list = await call("GET", "/admin/notifications", moderator);
    expect(list.statusCode).toBe(200);
    expect(list.json().unread).toBe(1);
    expect(list.json().items[0]).toMatchObject({
      kind: "submission_submitted",
      targetId: "submission-1",
      subject: "Demo",
      actorName: "Alice",
      details: { submissionKind: "create" },
      readAt: null
    });

    const id = list.json().items[0].id as string;
    expect((await call("POST", `/admin/notifications/${id}/read`, member)).statusCode).toBe(403);
    expect((await call("POST", `/admin/notifications/${id}/read`, admin)).statusCode).toBe(404);
    expect((await call("POST", `/admin/notifications/${id}/read`, moderator)).json().notification.readAt).not.toBeNull();
    expect((await call("GET", "/admin/notifications", moderator)).json().unread).toBe(0);

    await recordStaffNotifications(database.db, {
      kind: "report_message",
      targetId: "report-1",
      subject: "youtube",
      actorName: "Anonymous"
    });
    expect((await call("POST", "/admin/notifications/read-all", moderator)).json().updated).toBe(1);
    expect((await call("GET", "/admin/notifications", moderator)).json().unread).toBe(0);
    expect((await call("GET", "/admin/notifications", member)).statusCode).toBe(403);
  });

  it("skips the acting account and cleans notifications with their target", async () => {
    const { recordStaffNotifications, deleteStaffNotificationsForTarget } = await import("@/features/notifications/notification.service");
    await recordStaffNotifications(database.db, {
      kind: "report_created",
      targetId: "report-1",
      subject: "youtube",
      excludeUserId: MODERATOR
    });

    const rows = await database.db.select().from(staffNotification);
    expect(rows.map((row) => row.userId)).toEqual([ADMIN]);

    await deleteStaffNotificationsForTarget(database.db, "report-1");
    expect(await database.db.select().from(staffNotification)).toHaveLength(0);
  });

  it("stores push subscriptions, sends localized pushes and drops stale endpoints", async () => {
    vi.stubEnv("VAPID_PUBLIC_KEY", "public-key");
    vi.stubEnv("VAPID_PRIVATE_KEY", "private-key");
    vi.stubEnv("VAPID_SUBJECT", "mailto:test@nowly.me");

    expect((await call("GET", "/admin/notifications/push/key", moderator)).json()).toEqual({ publicKey: "public-key" });

    const subscription = {
      endpoint: ENDPOINT,
      keys: {
        p256dh: "p256dh-key",
        auth: "auth-key"
      },
      locale: "fr-FR"
    };
    expect((await call("POST", "/admin/notifications/push/subscribe", moderator, subscription)).statusCode).toBe(200);
    expect(await database.db.select().from(pushSubscription)).toHaveLength(1);

    const { recordStaffNotifications } = await import("@/features/notifications/notification.service");

    const { sendPushNotifications } = await import("@/features/notifications/notification.push");

    const delivered = await recordStaffNotifications(database.db, {
      kind: "submission_submitted",
      targetId: "submission-1",
      subject: "Demo",
      actorName: "Alice",
      details: { submissionKind: "update" },
      excludeUserId: ADMIN
    });
    await sendPushNotifications(delivered);

    expect(push.sendNotification).toHaveBeenCalledTimes(1);
    const [target, rawBody, options] = push.sendNotification.mock.calls[0] as unknown as [Record<string, unknown>, string, Record<string, unknown>];
    expect(target).toEqual({
      endpoint: ENDPOINT,
      keys: {
        p256dh: "p256dh-key",
        auth: "auth-key"
      }
    });
    expect(JSON.parse(rawBody)).toMatchObject({
      title: "Mise à jour à relire : Demo",
      body: "Alice a envoyé cette présence à la relecture.",
      url: "https://account.nowly.test/fr/moderation/review/submission-1"
    });
    expect(options).toMatchObject({
      vapidDetails: {
        subject: "mailto:test@nowly.me",
        publicKey: "public-key",
        privateKey: "private-key"
      }
    });

    push.sendNotification.mockRejectedValueOnce({ statusCode: 410 });
    await sendPushNotifications(delivered);
    expect(await database.db.select().from(pushSubscription)).toHaveLength(0);

    await call("POST", "/admin/notifications/push/subscribe", moderator, subscription);
    expect((await call("DELETE", "/admin/notifications/push/subscribe", moderator, { endpoint: ENDPOINT })).statusCode).toBe(200);
    expect(await database.db.select().from(pushSubscription)).toHaveLength(0);
  });
});