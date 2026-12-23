import { latestPresenceAnnouncement, processDuePresenceAnnouncements, publishPresenceAnnouncementNow, schedulePresenceAnnouncement } from "@/features/presence/announcement/queue";
import { slotCandidates } from "@/features/presence/announcement/slots";
import { adminAuditEvent } from "@nowly/database/schema/admin";
import { presence, presenceAnnouncement } from "@nowly/database/schema/presence";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDatabase, seedUser, type TestDatabase } from "./database";

vi.mock("@nowly/env/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@nowly/env/server")>();
  return {
    ...actual,
    serverEnv: {
      ...actual.serverEnv,
      FRONTEND_URL: "https://nowly.me",
      DISCORD_WEBHOOK_PRESENCE_URL: "https://discord.com/api/webhooks/test/token"
    }
  };
});

const announcement = (slug: string) => ({
  slug,
  name: slug,
  version: "1.0.0",
  kind: "published" as const,
  changelog: "First release."
});

const successFetch = () =>
  vi.fn(async (input: string | URL | Request) => {
    const url = String(input);

    if (url.includes("cdn.nowly.me")) return new Response(null, { status: 404 });

    return new Response(null, { status: 204 });
  });

let database: TestDatabase;

beforeAll(async () => {
  database = await createTestDatabase();
});

beforeEach(async () => {
  await database.reset();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

afterAll(() => database.close());

describe("presence announcement slots", () => {
  it("offers four slots a day, two in the morning and two in the afternoon, in Paris time", () => {
    const winter = new Date("2027-01-15T07:00:00.000Z");
    const summer = new Date("2027-07-15T05:00:00.000Z");

    expect([...slotCandidates(winter)].slice(0, 5).map((slot) => slot.toISOString())).toEqual([
      "2027-01-15T07:30:00.000Z",
      "2027-01-15T09:30:00.000Z",
      "2027-01-15T13:00:00.000Z",
      "2027-01-15T15:30:00.000Z",
      "2027-01-16T07:30:00.000Z"
    ]);
    expect([...slotCandidates(summer)].slice(0, 5).map((slot) => slot.toISOString())).toEqual([
      "2027-07-15T06:30:00.000Z",
      "2027-07-15T08:30:00.000Z",
      "2027-07-15T12:00:00.000Z",
      "2027-07-15T14:30:00.000Z",
      "2027-07-16T06:30:00.000Z"
    ]);
  });

  it("gives each announcement a slot and moves to the next day once the day is full", async () => {
    const slugs = ["one", "two", "three", "four", "five"];

    for (const slug of slugs) await database.db.insert(presence).values({ slug });

    const now = new Date("2027-01-15T07:00:00.000Z");
    const scheduled = [];

    for (const slug of slugs) scheduled.push(await schedulePresenceAnnouncement(announcement(slug), now));

    expect(scheduled.map((entry) => entry?.scheduledFor)).toEqual([
      "2027-01-15T07:30:00.000Z",
      "2027-01-15T09:30:00.000Z",
      "2027-01-15T13:00:00.000Z",
      "2027-01-15T15:30:00.000Z",
      "2027-01-16T07:30:00.000Z"
    ]);
    expect(await database.db.select().from(presenceAnnouncement)).toHaveLength(5);
  });

  it("keeps one announcement per slot when several are scheduled at once", async () => {
    const slugs = ["a", "b", "c", "d", "e"];

    for (const slug of slugs) await database.db.insert(presence).values({ slug });

    const now = new Date("2027-01-15T07:00:00.000Z");
    const scheduled = await Promise.all(slugs.map((slug) => schedulePresenceAnnouncement(announcement(slug), now)));

    expect(scheduled.map((entry) => entry?.scheduledFor).sort()).toEqual([
      "2027-01-15T07:30:00.000Z",
      "2027-01-15T09:30:00.000Z",
      "2027-01-15T13:00:00.000Z",
      "2027-01-15T15:30:00.000Z",
      "2027-01-16T07:30:00.000Z"
    ]);
  });

  it("sends due announcements and marks them sent", async () => {
    await database.db.insert(presence).values({ slug: "due" });
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const scheduled = await schedulePresenceAnnouncement(announcement("due"), past);

    const fetchMock = successFetch();

    vi.stubGlobal("fetch", fetchMock);
    await processDuePresenceAnnouncements();

    const [row] = await database.db
      .select()
      .from(presenceAnnouncement)
      .where(eq(presenceAnnouncement.id, scheduled?.id ?? ""));
    expect(row).toMatchObject({
      status: "sent",
      attempts: 1,
      lastError: null
    });
    expect(row.sentAt).toBeInstanceOf(Date);
    expect(fetchMock).toHaveBeenCalledWith("https://discord.com/api/webhooks/test/token", expect.objectContaining({ method: "POST" }));
  });

  it("keeps a failed announcement scheduled for retry", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await database.db.insert(presence).values({ slug: "retry" });
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const scheduled = await schedulePresenceAnnouncement(announcement("retry"), past);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);

        if (url.includes("cdn.nowly.me")) return new Response(null, { status: 404 });

        return new Response(null, { status: 500 });
      })
    );

    await processDuePresenceAnnouncements();

    const [row] = await database.db
      .select()
      .from(presenceAnnouncement)
      .where(eq(presenceAnnouncement.id, scheduled?.id ?? ""));
    expect(row).toMatchObject({
      status: "scheduled",
      attempts: 1
    });
    expect(row.lastError).toContain("rejected (500)");
    expect(row.lockedUntil).toBeInstanceOf(Date);
  });

  it("publishes a scheduled announcement immediately, audits it and exposes it on the detail", async () => {
    const userId = await seedUser(database.db, "admin-1");
    await database.db.insert(presence).values({ slug: "now" });
    const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const scheduled = await schedulePresenceAnnouncement(announcement("now"), future);

    expect(await latestPresenceAnnouncement("now")).toMatchObject({
      id: scheduled?.id,
      status: "scheduled"
    });

    vi.stubGlobal("fetch", successFetch());
    const published = await publishPresenceAnnouncementNow({
      slug: "now",
      actor: {
        kind: "user",
        userId
      }
    });

    expect(published).toMatchObject({
      id: scheduled?.id,
      status: "sent"
    });
    expect(published?.sentAt).not.toBeNull();
    expect(await latestPresenceAnnouncement("now")).toMatchObject({
      status: "sent",
      id: scheduled?.id
    });
    expect(
      await publishPresenceAnnouncementNow({
        slug: "now",
        actor: {
          kind: "user",
          userId
        }
      })
    ).toBeNull();

    const [audit] = await database.db.select().from(adminAuditEvent);
    expect(audit).toMatchObject({
      actorId: userId,
      action: "presence.announcement.publish",
      targetType: "presence",
      targetId: "now"
    });
  });
});