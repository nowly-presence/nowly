import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cosmeticsRoutes } from "@/features/cosmetics/cosmetics.routes";
import { redeemCodesAdminRoutes, redeemRoutes, resetRedeemFailures } from "@/features/redeem-codes/redeem-codes.routes";
import { adminAuditEvent } from "@nowly/database/schema/admin";
import { user } from "@nowly/database/schema/auth";
import { cosmeticClaim, cosmeticItem } from "@nowly/database/schema/cosmetic";
import { redeemCode, redeemCodeUse } from "@nowly/database/schema/redeem-code";
import { eq } from "drizzle-orm";
import { createTestDatabase, seedExtensionToken, seedUser, type TestDatabase } from "./database";
import { inject, mount } from "./http";

const mockSession = vi.hoisted(() => ({ userId: null as string | null }));

vi.mock("@/features/auth/better-auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn(async () => (mockSession.userId ? { user: { id: mockSession.userId } } : null)) }
  })
}));

const ADMIN = "admin-1";
const MODERATOR = "mod-1";
const ALICE = "alice";
const BOB = "bob";
const INVALID = { error: "INVALID_CODE" };

let database: TestDatabase;
let current: ReturnType<typeof build>;

const app = () => current;

const build = () => mount("/cosmetics", cosmeticsRoutes).route("/cosmetics", redeemRoutes).route("/admin/redeem-codes", redeemCodesAdminRoutes);

const admin = async (method: string, url: string, payload?: unknown, as: string | null = ADMIN) => {
  mockSession.userId = as;
  const response = await inject(app(), {
    method,
    url: `/admin/redeem-codes${url}`,
    payload
  });
  mockSession.userId = null;
  return response;
};

const tokens = new Map<string, string>();

const redeem = async (userId: string, code: unknown, remoteAddress?: string) => {
  if (!tokens.has(userId)) tokens.set(
    userId,
    await seedExtensionToken({
      userId,
      scopes: ["sync"]
    })
  );

  return inject(app(), {
    method: "POST",
    url: "/cosmetics/redeem",
    headers: { authorization: `Bearer ${tokens.get(userId)}` },
    payload: { code },
    remoteAddress
  });
};

const seedItem = async (slug: string, retired = false) => {
  await database.db.insert(cosmeticItem).values({
    id: slug,
    slug,
    type: "cosmetic",
    name: { en: slug },
    version: 1,
    manifest: {},
    storageKey: `cosmetics/${slug}.json`,
    packageUrl: `https://cdn.nowly.me/cosmetics/${slug}.json`,
    sha256: "x",
    size: 1,
    signature: "x",
    signedAt: "2026-12-01T00:00:00Z",
    retiredAt: retired ? new Date() : null
  });
  return slug;
};

const create = async (extra: Record<string, unknown> = {}) => {
  const response = await admin("POST", "", {
    label: "Launch",
    itemIds: ["bat"],
    ...extra
  });
  return {
    response,
    code: response.json().code as string
  };
};

const owned = async (userId: string) =>
  (await database.db.select().from(cosmeticClaim).where(eq(cosmeticClaim.userId, userId))).map((claim) => claim.itemId).sort();

beforeAll(async () => {
  database = await createTestDatabase();
});
beforeEach(async () => {
  await database.reset();

  for (const id of [ADMIN, MODERATOR, ALICE, BOB]) await seedUser(database.db, id);

  await database.db.update(user).set({ role: "admin" }).where(eq(user.id, ADMIN));
  await database.db.update(user).set({ role: "moderator" }).where(eq(user.id, MODERATOR));
  await seedItem("bat");
  await seedItem("cat");
  vi.stubEnv("REDEEM_CODE_SECRET", "test-redeem-secret");
  current = build();
  tokens.clear();
  resetRedeemFailures();
  mockSession.userId = null;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});
afterAll(() => database.close());

describe("creating codes", () => {
  it("returns a formatted code once and stores only a hash and a hint", async () => {
    const { response, code } = await create();

    expect(response.statusCode).toBe(201);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/);

    const [row] = await database.db.select().from(redeemCode);
    expect(row.hint).toBe(code.replaceAll("-", "").slice(-4));
    expect(JSON.stringify(row)).not.toContain(code.replaceAll("-", ""));

    const listed = await admin("GET", "");
    expect(listed.json().codes).toHaveLength(1);
    expect(listed.body).not.toContain(row.codeHash);
    expect(listed.body).not.toContain(code.replaceAll("-", ""));
    expect(listed.json().codes[0]).toMatchObject({
      hint: row.hint,
      usedCount: 0,
      items: [
        {
          id: "bat",
          slug: "bat"
        }
      ]
    });
  });

  it("accepts a custom code and refuses short, duplicate or unknown-item ones", async () => {
    expect((await create({ code: "spring-2026" })).response.statusCode).toBe(201);
    expect((await create({ code: "SPRING 2026" })).response.statusCode).toBe(409);
    expect((await create({ code: "short" })).response.statusCode).toBe(400);
    expect(
      (
        await create({
          itemIds: ["nope"]
        })
      ).response.statusCode
    ).toBe(400);
    expect(
      (
        await create({
          itemIds: []
        })
      ).response.statusCode
    ).toBe(400);
    expect(
      (
        await create({
          startsAt: "2026-12-02T00:00:00Z",
          expiresAt: "2026-12-01T00:00:00Z"
        })
      ).response.statusCode
    ).toBe(400);
  });

  it("is staff only and answers 503 without the secret", async () => {
    expect((await admin("GET", "", undefined, MODERATOR)).statusCode).toBe(403);
    expect((await admin("GET", "", undefined, null)).statusCode).toBe(401);
    vi.stubEnv("REDEEM_CODE_SECRET", "");
    expect((await create()).response.statusCode).toBe(503);
    expect((await redeem(ALICE, "ANYTHING1234")).statusCode).toBe(503);
  });

  it("records audit events without the code", async () => {
    const { response, code } = await create();

    const id = response.json().entry.id;
    await admin("PATCH", `/${id}`, { label: "Renamed" });
    await admin("PATCH", `/${id}`, { disabled: true });
    await admin("DELETE", `/${id}`);

    const events = await database.db.select().from(adminAuditEvent);
    expect(events.map((event) => event.action).sort()).toEqual(["redeem-code.create", "redeem-code.delete", "redeem-code.disable", "redeem-code.update"]);
    expect(JSON.stringify(events)).not.toContain(code.replaceAll("-", ""));
    expect(events.every((event) => event.targetId === id)).toBe(true);
  });

  it("updates label, limits and items", async () => {
    const { response } = await create();

    const id = response.json().entry.id;
    const patched = await admin("PATCH", `/${id}`, {
      label: "Pack",
      maxUses: 3,
      itemIds: ["bat", "cat"]
    });

    expect(patched.json().entry).toMatchObject({
      label: "Pack",
      maxUses: 3,
      items: [
        { id: "bat" },
        { id: "cat" }
      ]
    });
    expect(
      (
        await admin("PATCH", `/${id}`, {
          itemIds: ["nope"]
        })
      ).statusCode
    ).toBe(400);
    expect((await admin("PATCH", "/missing", { label: "x" })).statusCode).toBe(404);
    expect((await admin("DELETE", "/missing")).statusCode).toBe(404);
  });
});

describe("redeeming", () => {
  it("grants the item to the locker, with or without dashes and in any case", async () => {
    const { code } = await create();

    const response = await redeem(ALICE, code.toLowerCase().replaceAll("-", " "));

    expect(response.statusCode).toBe(200);
    expect(response.json().items).toMatchObject([
      {
        item: { id: "bat" },
        alreadyOwned: false
      }
    ]);
    expect(await owned(ALICE)).toEqual(["bat"]);

    const locker = await inject(app(), {
      url: "/cosmetics/locker",
      headers: { authorization: `Bearer ${tokens.get(ALICE)}` }
    });
    expect(locker.statusCode).toBe(200);
    expect(locker.json().claims).toHaveLength(1);
  });

  it("grants every item of a pack and skips retired ones", async () => {
    await seedItem("old", true);
    const { code } = await create({
      itemIds: ["bat", "cat", "old"]
    });

    const response = await redeem(ALICE, code);

    expect(
      response.json().items.map(
        (entry: {
          item: {
            id: string;
          };
        }) => entry.item.id
      )
    ).toEqual(["bat", "cat"]);
    expect(await owned(ALICE)).toEqual(["bat", "cat"]);
  });

  it("does not claim an item twice and flags it as owned", async () => {
    const first = await create({
      itemIds: ["bat"]
    });

    const second = await create({
      itemIds: ["bat", "cat"]
    });
    await redeem(ALICE, first.code);
    const response = await redeem(ALICE, second.code);

    expect(response.json().items).toMatchObject([
      {
        item: { id: "bat" },
        alreadyOwned: true
      },
      {
        item: { id: "cat" },
        alreadyOwned: false
      }
    ]);
    expect(await owned(ALICE)).toEqual(["bat", "cat"]);
  });

  it("lets each account use a code once", async () => {
    const { code } = await create();
    expect((await redeem(ALICE, code)).statusCode).toBe(200);
    const again = await redeem(ALICE, code);
    expect(again.statusCode).toBe(400);
    expect(again.json()).toEqual(INVALID);
    expect((await redeem(BOB, code)).statusCode).toBe(200);

    const [row] = await database.db.select().from(redeemCode);
    expect(row.usedCount).toBe(2);
    expect(await database.db.select().from(redeemCodeUse)).toHaveLength(2);
  });

  it("never exceeds max uses under parallel redemptions", async () => {
    const { code } = await create({ maxUses: 2 });

    const users = ["u1", "u2", "u3", "u4", "u5", "u6"];

    for (const id of users) await seedUser(database.db, id);

    const responses = await Promise.all(users.map((id) => redeem(id, code)));
    expect(responses.filter((response) => response.statusCode === 200)).toHaveLength(2);

    const [row] = await database.db.select().from(redeemCode);
    expect(row.usedCount).toBe(2);
    expect(await database.db.select().from(redeemCodeUse)).toHaveLength(2);
    expect((await database.db.select().from(cosmeticClaim)).length).toBe(2);
  });

  it("does not double count the same account racing itself", async () => {
    const { code } = await create();

    const responses = await Promise.all([
      redeem(ALICE, code),
      redeem(ALICE, code),
      redeem(ALICE, code)
    ]);

    expect(responses.filter((response) => response.statusCode === 200)).toHaveLength(1);
    expect((await database.db.select().from(redeemCode))[0].usedCount).toBe(1);
  });

  it("answers the same error for every kind of refusal", async () => {
    vi.useFakeTimers({
      toFake: ["Date"]
    });
    vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));

    const expired = await create({ expiresAt: "2026-12-09T00:00:00Z" });

    const upcoming = await create({ startsAt: "2026-12-11T00:00:00Z" });

    const disabled = await create();
    await admin("PATCH", `/${disabled.response.json().entry.id}`, { disabled: true });
    const exhausted = await create({ maxUses: 1 });
    await redeem(BOB, exhausted.code);
    const used = await create();
    await redeem(ALICE, used.code);

    const refusals = await Promise.all(
      [expired.code, upcoming.code, disabled.code, exhausted.code, used.code, "ZZZZ-ZZZZ-ZZZZ-ZZZZ", "x"].map((code) => redeem(ALICE, code))
    );

    for (const response of refusals) {
      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual(INVALID);
    }

    expect(await owned(ALICE)).toEqual(["bat"]);
  });

  it("honours the validity window", async () => {
    vi.useFakeTimers({
      toFake: ["Date"]
    });
    vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));
    const { code } = await create({
      startsAt: "2026-12-11T00:00:00Z",
      expiresAt: "2026-12-12T00:00:00Z"
    });

    expect((await redeem(ALICE, code)).statusCode).toBe(400);
    vi.setSystemTime(new Date("2026-12-11T06:00:00Z"));
    expect((await redeem(ALICE, code)).statusCode).toBe(200);
    vi.setSystemTime(new Date("2026-12-12T00:00:01Z"));
    expect((await redeem(BOB, code)).statusCode).toBe(400);
  });

  it("requires a signed-in account and a valid body", async () => {
    expect(
      (
        await inject(app(), {
          method: "POST",
          url: "/cosmetics/redeem",
          payload: { code: "ABCDEFGH" }
        })
      ).statusCode
    ).toBe(401);
    expect((await redeem(ALICE, 12)).statusCode).toBe(400);

    const syncless = await seedExtensionToken({
      userId: ALICE,
      scopes: ["creator"]
    });

    const response = await inject(app(), {
      method: "POST",
      url: "/cosmetics/redeem",
      headers: { authorization: `Bearer ${syncless}` },
      payload: { code: "ABCDEFGH" }
    });
    expect(response.statusCode).toBe(401);
  });

  it("rate limits attempts per account and locks after repeated failures", async () => {
    const { code } = await create();

    for (let attempt = 0; attempt < 5; attempt++) expect((await redeem(ALICE, `WRONG-CODE-${attempt}`)).statusCode).toBe(400);

    const locked = await redeem(ALICE, code);
    expect(locked.statusCode).toBe(429);
    expect(Number(locked.headers["retry-after"])).toBeGreaterThan(0);
    expect(await owned(ALICE)).toEqual([]);
    expect((await redeem(BOB, code)).statusCode).toBe(200);
  });

  it("rate limits per account even on success-shaped traffic, and per IP", async () => {
    const { code } = await create({ maxUses: 1 });
    await redeem(BOB, code);

    resetRedeemFailures();
    const statuses: number[] = [];

    for (let attempt = 0; attempt < 11; attempt++) {
      resetRedeemFailures();
      statuses.push((await redeem(ALICE, code)).statusCode);
    }

    expect(statuses.slice(0, 10).every((status) => status === 400)).toBe(true);
    expect(statuses[10]).toBe(429);

    const ipStatuses: number[] = [];

    for (let attempt = 0; attempt < 31; attempt++) {
      const id = `ip-${attempt}`;
      await seedUser(database.db, id);
      ipStatuses.push((await redeem(id, code, "203.0.113.9")).statusCode);
    }

    expect(ipStatuses[29]).toBe(400);
    expect(ipStatuses[30]).toBe(429);
  });
});