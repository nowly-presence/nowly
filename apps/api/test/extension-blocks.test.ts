import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { extensionBlocksAdminRoutes, extensionBlocksRoutes } from "@/features/extension-blocks/extension-blocks.routes";
import { adminAuditEvent } from "@nowly/database/schema/admin";
import { extensionBlock } from "@nowly/database/schema/extension-block";
import { user } from "@nowly/database/schema/auth";
import { blockMatches, compareExtensionVersions, parseExtensionVersion } from "@nowly/shared/extension-blocks";
import { eq } from "drizzle-orm";
import { createTestDatabase, seedUser, type TestDatabase } from "./database";
import { inject, mount } from "./http";

const mockSession = vi.hoisted(() => ({ userId: null as string | null }));

vi.mock("@/features/auth/better-auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn(async () => (mockSession.userId ? { user: { id: mockSession.userId } } : null)) }
  })
}));

const ADMIN = "admin-1";
const MODERATOR = "mod-1";

let database: TestDatabase;

const app = () => mount("/extension", extensionBlocksRoutes).route("/admin/extension-blocks", extensionBlocksAdminRoutes);

const admin = async (method: string, url: string, payload?: unknown, as: string | null = ADMIN) => {
  mockSession.userId = as;
  const response = await inject(app(), {
    method,
    url: `/admin/extension-blocks${url}`,
    payload
  });
  mockSession.userId = null;
  return response;
};

const create = (extra: Record<string, unknown> = {}) =>
  admin("POST", "", {
    versions: ["2.6.5"],
    message: { en: "Update now." },
    translate: false,
    ...extra
  });

const check = (query: string) => inject(app(), { url: `/extension/blocks?${query}` });

beforeAll(async () => {
  database = await createTestDatabase();
});
beforeEach(async () => {
  await database.reset();
  await seedUser(database.db, ADMIN);
  await seedUser(database.db, MODERATOR);
  await database.db.update(user).set({ role: "admin" }).where(eq(user.id, ADMIN));
  await database.db.update(user).set({ role: "moderator" }).where(eq(user.id, MODERATOR));
  mockSession.userId = null;
});
afterAll(() => database.close());

describe("version helpers", () => {
  it("parses 1 to 4 numeric parts and compares with missing parts as 0", () => {
    expect(parseExtensionVersion("2.6")).toEqual([2, 6, 0, 0]);
    expect(parseExtensionVersion("2.1.0.1")).toEqual([2, 1, 0, 1]);
    expect(["", "a.b", "1.2.3.4.5", "2..1", "v2.6", "2.6.5-beta"].map(parseExtensionVersion)).toEqual(Array(6).fill(null));
    expect(compareExtensionVersions("2.6", "2.6.0.0")).toBe(0);
    expect(compareExtensionVersions("2.6.10", "2.6.9")).toBeGreaterThan(0);
    expect(compareExtensionVersions("2.1.0.1", "2.1.0.2")).toBeLessThan(0);
    expect(compareExtensionVersions("x", "2.6")).toBeNull();
  });

  it("matches active blocks only, needs a target and respects the store", () => {
    const block: Parameters<typeof blockMatches>[0] = {
      status: "active",
      versions: ["2.6.5"],
      below: null,
      store: null
    };
    expect(blockMatches(block, "2.6.5.0", "chrome")).toBe(true);
    expect(blockMatches(block, "2.6.6", "chrome")).toBe(false);
    expect(
      blockMatches(
        {
          ...block,
          status: "lifted"
        },
        "2.6.5",
        null
      )
    ).toBe(false);
    expect(
      blockMatches(
        {
          ...block,
          versions: []
        },
        "2.6.5",
        null
      )
    ).toBe(false);
    expect(
      blockMatches(
        {
          ...block,
          versions: [],
          below: "2.6.5"
        },
        "2.6.5",
        null
      )
    ).toBe(false);
    expect(
      blockMatches(
        {
          ...block,
          versions: [],
          below: "2.6.5"
        },
        "2.6.4",
        null
      )
    ).toBe(true);
    expect(
      blockMatches(
        {
          ...block,
          store: "firefox"
        },
        "2.6.5",
        "chrome"
      )
    ).toBe(false);
    expect(
      blockMatches(
        {
          ...block,
          store: "firefox"
        },
        "2.6.5",
        null
      )
    ).toBe(false);
  });
});

describe("public check", () => {
  it("blocks an exact version and returns only blocked and message", async () => {
    await create({ note: "secret staff note" });
    const response = await check("version=2.6.5&store=chrome");
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      blocked: true,
      message: { en: "Update now." }
    });
    expect(response.headers["cache-control"]).toContain("max-age");
    expect(response.headers["set-cookie"]).toBeUndefined();
    expect(response.body).not.toContain("secret staff note");
    expect((await check("version=2.6.6")).json()).toEqual({
      blocked: false,
      message: null
    });
  });

  it("blocks every version below the limit", async () => {
    await create({
      versions: [],
      below: "2.6.5"
    });
    expect((await check("version=2.6.4")).json().blocked).toBe(true);
    expect((await check("version=2.6.4.9")).json().blocked).toBe(true);
    expect((await check("version=2.6.5")).json().blocked).toBe(false);
    expect((await check("version=2.7")).json().blocked).toBe(false);
  });

  it("filters by store, null meaning both", async () => {
    await create({ store: "firefox" });
    expect((await check("version=2.6.5&store=firefox")).json().blocked).toBe(true);
    expect((await check("version=2.6.5&store=chrome")).json().blocked).toBe(false);
    expect((await check("version=2.6.5")).json().blocked).toBe(false);
    await database.reset();
    await seedUser(database.db, ADMIN);
    await database.db.update(user).set({ role: "admin" }).where(eq(user.id, ADMIN));
    await create();
    expect((await check("version=2.6.5&store=chrome")).json().blocked).toBe(true);
    expect((await check("version=2.6.5&store=firefox")).json().blocked).toBe(true);
  });

  it("stops blocking once lifted and blocks again when re-activated", async () => {
    const { block } = (await create()).json();
    await admin("POST", `/${block.id}/lift`);
    expect((await check("version=2.6.5")).json().blocked).toBe(false);
    await admin("POST", `/${block.id}/reactivate`);
    expect((await check("version=2.6.5")).json().blocked).toBe(true);
  });

  it("answers blocked:false for an invalid version and 400 for a bad query", async () => {
    await create();
    expect((await check("version=banana")).json()).toEqual({
      blocked: false,
      message: null
    });
    expect((await check("version=2.6.5.1.1")).json().blocked).toBe(false);
    expect((await check("")).statusCode).toBe(400);
    expect((await check("version=2.6.5&store=opera")).statusCode).toBe(400);
    expect((await check("version=2.6.5&extra=1")).statusCode).toBe(400);
  });
});

describe("admin", () => {
  it("refuses visitors and roles without the manage capability", async () => {
    expect((await admin("GET", "", undefined, null)).statusCode).toBe(401);
    expect((await admin("GET", "", undefined, MODERATOR)).statusCode).toBe(403);
    expect(
      (
        await admin(
          "POST",
          "",
          {
            versions: ["2.6.5"],
            message: { en: "x" }
          },
          MODERATOR
        )
      ).statusCode
    ).toBe(403);
    expect(await database.db.select().from(extensionBlock)).toHaveLength(0);
  });

  it("creates, lists, updates, lifts and deletes with an audit row each", async () => {
    const created = await create({ note: "n" });
    expect(created.statusCode).toBe(201);
    const { block } = created.json();
    expect(block).toMatchObject({
      status: "active",
      versions: ["2.6.5"],
      below: null,
      store: null,
      note: "n",
      createdBy: ADMIN,
      warning: null
    });

    expect((await admin("GET", "")).json().blocks).toHaveLength(1);

    const updated = await admin("PATCH", `/${block.id}`, {
      versions: [],
      below: "2.7.0",
      store: "chrome",
      message: {
        en: "Changed",
        fr: "Change"
      },
      translate: false
    });
    expect(updated.json().block).toMatchObject({
      below: "2.7.0",
      store: "chrome",
      message: {
        en: "Changed",
        fr: "Change"
      }
    });

    expect((await admin("POST", `/${block.id}/lift`)).json().block.status).toBe("lifted");
    expect((await admin("DELETE", `/${block.id}`)).statusCode).toBe(200);
    expect((await admin("DELETE", `/${block.id}`)).statusCode).toBe(404);

    const actions = (await database.db.select().from(adminAuditEvent)).map((row) => row.action).sort();
    expect(actions).toEqual(["extension-block.create", "extension-block.delete", "extension-block.lift", "extension-block.update"]);
  });

  it("rejects invalid blocks and an unknown id", async () => {
    expect(
      (
        await admin("POST", "", {
          versions: [],
          message: { en: "x" }
        })
      ).statusCode
    ).toBe(400);
    expect(
      (
        await admin("POST", "", {
          versions: ["nope"],
          message: { en: "x" }
        })
      ).statusCode
    ).toBe(400);
    expect(
      (
        await admin("POST", "", {
          versions: ["2.6.5"],
          message: { fr: "x" }
        })
      ).statusCode
    ).toBe(400);
    expect(
      (
        await admin("POST", "", {
          versions: ["2.6.5"],
          message: { en: "x" },
          extra: 1
        })
      ).statusCode
    ).toBe(400);
    expect(
      (
        await admin("PATCH", "/missing", {
          versions: ["2.6.5"],
          message: { en: "x" }
        })
      ).statusCode
    ).toBe(404);
  });

  it("saves a block reaching versions before 2.6.3 with a warning", async () => {
    const response = await create({
      versions: ["2.6.2"]
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().block.warning.code).toBe("LEGACY_VERSIONS_CANNOT_REACT");
    expect(
      (
        await create({
          versions: [],
          below: "2.6.5"
        })
      ).json().block.warning
    ).not.toBeNull();
  });
});