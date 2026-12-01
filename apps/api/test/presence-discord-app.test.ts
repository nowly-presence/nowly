import { presence } from "@nowly/database/schema/presence";
import { discordAppIdOf, NOWLY_DISCORD_APP_ID } from "@nowly/shared";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDatabase, type TestDatabase } from "./database";
import { inject, mount } from "./http";

const SECRET = "publication-secret";
const OWN_APP_ID = "1076862546658738236";

let database: TestDatabase;

const app = async () => mount("/presences", (await import("@/features/presence/presence.routes")).presenceRoutes);

const sync = async (payload: unknown, authorization = `Bearer ${SECRET}`) =>
  inject(await app(), {
    method: "POST",
    url: "/presences/sync",
    headers: { authorization },
    payload: payload as Record<string, unknown>
  });

const entry = (slug: string, metadata: Record<string, unknown> = {}) => ({
  slug,
  type: "new",
  name: slug,
  version: "1.0.0",
  changelog: "Add it",
  metadata: {
    name: slug,
    ...metadata
  }
});

beforeAll(async () => {
  database = await createTestDatabase();
});
beforeEach(async () => {
  vi.stubEnv("API_SECRET_KEY", SECRET);
  await database.reset();
});
afterEach(() => vi.unstubAllEnvs());
afterAll(() => database.close());

describe("Discord application of a presence", () => {
  it("is the declared one, else Nowly's, and never guessed from a bad value", () => {
    expect(discordAppIdOf(OWN_APP_ID)).toBe(OWN_APP_ID);
    expect(discordAppIdOf(undefined)).toBe(NOWLY_DISCORD_APP_ID);
    expect(discordAppIdOf("")).toBe(NOWLY_DISCORD_APP_ID);

    for (const value of [
      "123",
      "1".repeat(21),
      ` ${OWN_APP_ID}`,
      "abc".repeat(6),
      Number(OWN_APP_ID),
      null
    ])
      expect(discordAppIdOf(value)).toBeNull();
  });

  it("is stored with the published metadata", async () => {
    const response = await sync({
      presences: [entry("youtube", { discordAppId: OWN_APP_ID })]
    });

    expect(response.statusCode).toBe(200);
    const [stored] = await database.db.select().from(presence);
    expect(stored.metadata).toMatchObject({ discordAppId: OWN_APP_ID });
  });

  it.each(["123", "", "not-an-id-at-all-0000", 1076862546658738])("rejects the whole batch before any write when an ID is %j", async (discordAppId) => {
    const response = await sync({
      presences: [
        entry("youtube"),
        entry("prime-video", { discordAppId })
      ]
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      error: "INVALID_REQUEST_BODY",
      issues: [expect.stringContaining("prime-video")]
    });
    expect(await database.db.select().from(presence)).toEqual([]);
  });
});

describe("publication sync body", () => {
  it.each([
    ["a missing body", undefined],
    [
      "presences that are not a list",
      { presences: "youtube" }
    ],
    [
      "an entry without a slug",
      {
        presences: [
          {
            type: "new",
            name: "x"
          }
        ]
      }
    ],
    [
      "slugs to archive that are not strings",
      {
        presences: [],
        archivedSlugs: [1]
      }
    ]
  ])("rejects %s", async (_label, payload) => {
    const response = await sync(payload);

    expect(response.statusCode).toBe(400);
    expect(await database.db.select().from(presence)).toEqual([]);
  });

  it("accepts an archive-only request", async () => {
    expect(
      (
        await sync({
          archivedSlugs: ["youtube"],
          presences: [],
          pr: "12"
        })
      ).statusCode
    ).toBe(200);
  });

  it.each([`Bearer ${SECRET}x`, `Bearer ${SECRET.slice(1)}`, SECRET, ""])("refuses the authorization %j", async (authorization) => {
    expect(
      (
        await sync(
          {
            presences: []
          },
          authorization
        )
      ).statusCode
    ).toBe(401);
  });
});