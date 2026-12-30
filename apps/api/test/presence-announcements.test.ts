import { adminAuditEvent } from "@nowly/database/schema/admin";
import { user } from "@nowly/database/schema/auth";
import { creatorPresence } from "@nowly/database/schema/creator";
import { presence, presenceAnnouncement, presenceVersion } from "@nowly/database/schema/presence";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { pngImage } from "./creator-images.fixture";
import { createTestDatabase, seedUser, type TestDatabase } from "./database";
import { inject, mount } from "./http";

const mockSession = vi.hoisted(() => ({ userId: null as string | null }));

vi.mock("@/features/auth/better-auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn(async () => (mockSession.userId ? { user: { id: mockSession.userId } } : null)) }
  })
}));

const MODERATOR = "moderator-1";
const ADMIN = "admin-1";
const USER = "user-1";
const WEBHOOK = "https://discord.com/api/webhooks/test/token";

let database: TestDatabase;
let logo: Uint8Array<ArrayBuffer>;

const app = async () => mount("/presence-announcements", (await import("@/features/presence/announcement/routes")).presenceAnnouncementRoutes);

const asSession = async (userId: string, request: Parameters<typeof inject>[1]) => {
  mockSession.userId = userId;
  const response = await inject(await app(), request);
  mockSession.userId = null;
  return response;
};

const seedCodePresence = async (slug: string, updatedAt: Date, withAnnouncement = false) => {
  await database.db.insert(presence).values({
    slug,
    metadata: {
      name: slug === "faceit" ? "Faceit" : slug,
      author: {
        name: "zzuluu",
        github: "zzuluu"
      },
      color: "#FF5500"
    },
    version: "1.0.0",
    updatedAt
  });
  await database.db.insert(presenceVersion).values({
    slug,
    version: "1.0.0",
    changelog: JSON.stringify({
      "en-US": "First release.",
      "fr-FR": "Première version."
    }),
    author: "zzuluu",
    authorGithub: "zzuluu",
    versionType: "new"
  });

  if (withAnnouncement) {
    await database.db.insert(presenceAnnouncement).values({
      id: `announcement-${slug}`,
      slug,
      version: "1.0.0",
      kind: "published",
      payload: {
        slug,
        name: slug,
        version: "1.0.0",
        kind: "published",
        changelog: "First release."
      },
      scheduledFor: new Date(Date.now() + 60 * 60 * 1000)
    });
  }
};

beforeAll(async () => {
  database = await createTestDatabase();
  const image = await pngImage(64, 64);
  logo = new Uint8Array(Buffer.from(image.split(",")[1], "base64"));
});

beforeEach(async () => {
  await database.reset();

  for (const id of [MODERATOR, ADMIN, USER]) await seedUser(database.db, id);

  await database.db.update(user).set({ role: "moderator" }).where(eq(user.id, MODERATOR));
  await database.db.update(user).set({ role: "admin" }).where(eq(user.id, ADMIN));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(() => database.close());

describe("Presence announcements for code presences", () => {
  it("lists published code presences with their announcement slot", async () => {
    await seedCodePresence("faceit", new Date("2026-12-29T10:00:00Z"));
    await seedCodePresence("scheduled-one", new Date("2026-12-28T10:00:00Z"), true);
    await database.db.insert(presence).values({
      slug: "creator-one",
      metadata: { name: "Creator One" },
      updatedAt: new Date("2026-12-30T10:00:00Z")
    });
    await database.db.insert(creatorPresence).values({
      slug: "creator-one",
      definition: { name: "Creator One" }
    });

    expect((await asSession(USER, { url: "/presence-announcements/published" })).statusCode).toBe(403);

    const response = await asSession(MODERATOR, { url: "/presence-announcements/published" });
    expect(response.statusCode).toBe(200);
    expect(response.json().items).toEqual([
      {
        slug: "faceit",
        name: "Faceit",
        version: "1.0.0",
        author: "zzuluu",
        updatedAt: "2026-12-29T10:00:00.000Z",
        announcement: null
      },
      {
        slug: "scheduled-one",
        name: "scheduled-one",
        version: "1.0.0",
        author: "zzuluu",
        updatedAt: "2026-12-28T10:00:00.000Z",
        announcement: expect.objectContaining({
          id: "announcement-scheduled-one",
          status: "scheduled"
        })
      }
    ]);
  });

  it("schedules an announcement from the catalog and audits it once", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_PRESENCE_URL", WEBHOOK);
    await seedCodePresence("faceit", new Date("2026-12-29T10:00:00Z"));
    const url = "/presence-announcements/faceit/schedule";

    expect(
      (
        await asSession(MODERATOR, {
          method: "POST",
          url
        })
      ).statusCode
    ).toBe(403);

    const scheduled = await asSession(ADMIN, {
      method: "POST",
      url
    });
    expect(scheduled.statusCode).toBe(200);
    expect(scheduled.json()).toMatchObject({ status: "scheduled" });

    const rows = await database.db.select().from(presenceAnnouncement);
    expect(rows).toMatchObject([
      {
        slug: "faceit",
        version: "1.0.0",
        kind: "published",
        status: "scheduled",
        payload: {
          slug: "faceit",
          name: "Faceit",
          version: "1.0.0",
          kind: "published",
          changelog: "First release.",
          color: "#FF5500",
          author: {
            name: "zzuluu",
            github: "zzuluu"
          }
        }
      }
    ]);

    const again = await asSession(ADMIN, {
      method: "POST",
      url
    });
    expect(again.statusCode).toBe(200);
    expect(again.json().id).toBe(scheduled.json().id);
    expect(await database.db.select().from(presenceAnnouncement)).toHaveLength(1);

    const actions = await database.db.select().from(adminAuditEvent);
    expect(actions.map((action) => [action.action, action.targetId])).toEqual([["presence.announcement.schedule", "faceit"]]);
  });

  it("renders the card before scheduling and publishes the scheduled announcement now", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_PRESENCE_URL", WEBHOOK);
    await seedCodePresence("faceit", new Date("2026-12-29T10:00:00Z"));
    const fetchMock = vi.fn(async (input: string | URL | Request) =>
      String(input).includes("cdn.nowly.me") ? new Response(logo, { status: 200 }) : new Response(null, { status: 204 })
    );
    vi.stubGlobal("fetch", fetchMock);

    expect((await asSession(MODERATOR, { url: "/presence-announcements/faceit/image" })).statusCode).toBe(403);

    const image = await asSession(ADMIN, { url: "/presence-announcements/faceit/image" });
    expect(image.statusCode).toBe(200);
    expect(image.headers["content-type"]).toBe("image/png");
    expect(image.rawPayload.subarray(0, 8)).toEqual(Buffer.from("89504e470d0a1a0a", "hex"));
    expect(fetchMock.mock.calls.map(([input]) => String(input))).toEqual(["https://cdn.nowly.me/presences/faceit/assets/logo.png"]);

    await asSession(ADMIN, {
      method: "POST",
      url: "/presence-announcements/faceit/schedule"
    });
    const published = await asSession(ADMIN, {
      method: "POST",
      url: "/presence-announcements/faceit/publish-now"
    });
    expect(published.statusCode).toBe(200);
    expect(published.json()).toMatchObject({ status: "sent" });
    expect(
      (
        await asSession(ADMIN, {
          method: "POST",
          url: "/presence-announcements/faceit/publish-now"
        })
      ).statusCode
    ).toBe(409);
  });

  it("answers 404 for an unknown presence", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_PRESENCE_URL", WEBHOOK);
    expect(
      (
        await asSession(ADMIN, {
          method: "POST",
          url: "/presence-announcements/missing/schedule"
        })
      ).statusCode
    ).toBe(404);
  });
});