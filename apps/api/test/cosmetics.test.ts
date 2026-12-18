import { createPublicKey, generateKeyPairSync, verify } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { canonicalJson, sha256Base64Url } from "@/shared/crypto.service";
import { accountRoutes } from "@/features/account/account.routes";
import { deleteAccountData } from "@/features/account/account.service";
import { cosmeticsAdminRoutes, cosmeticsRoutes } from "@/features/cosmetics/cosmetics.routes";
import { cosmeticClaim } from "@nowly/database/schema/cosmetic";
import { user } from "@nowly/database/schema/auth";
import { adventKey, cosmeticSignedPayload } from "@nowly/shared/cosmetic-offers";
import { eq } from "drizzle-orm";
import { createTestDatabase, seedExtensionToken, seedUser, type TestDatabase } from "./database";
import { inject, mount } from "./http";

const mockSession = vi.hoisted(() => ({ userId: null as string | null }));

vi.mock("@/features/auth/better-auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn(async () => (mockSession.userId ? { user: { id: mockSession.userId } } : null)) }
  })
}));

const boosters = vi.hoisted(() => new Set<string>());

vi.mock("@/features/discord-community/discord-community.service", () => ({
  communityStatus: async (discordId: string) => ({
    member: true,
    boosting: boosters.has(discordId)
  })
}));

const ADMIN = "admin-1";
const ALICE = "alice";
const BOB = "bob";
const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });

let database: TestDatabase;
let storage: string;

const app = async () => mount("/cosmetics", cosmeticsRoutes).route("/admin/cosmetics", cosmeticsAdminRoutes).route("/", accountRoutes);

const tokenOf = async (userId: string) => ({
  authorization: `Bearer ${await seedExtensionToken({
    userId,
    scopes: ["sync"]
  })}`
});

const asAdmin = () => {
  mockSession.userId = ADMIN;
};

const asVisitor = () => {
  mockSession.userId = null;
};

const pack = (id: string, files: Record<string, string> = {}) => ({
  manifest: {
    id,
    type: "cosmetic",
    slot: "companion",
    library: 1
  },
  files: {
    "script.js": "cosmetic.frame(() => {});",
    ...files
  }
});

const upload = async (id: string, extra: Record<string, unknown> = {}) => {
  asAdmin();
  const response = await inject(await app(), {
    method: "POST",
    url: "/admin/cosmetics/items",
    payload: {
      package: pack(id),
      name: `The ${id}`,
      translate: false,
      ...extra
    }
  });
  asVisitor();
  return response;
};

const putOffers = async (offers: Record<string, unknown>[]) => {
  asAdmin();
  const response = await inject(await app(), {
    method: "PUT",
    url: "/admin/cosmetics/offers",
    payload: { offers }
  });
  asVisitor();
  return response;
};

const setUpAdvent = async () => {
  const items: string[] = [];

  for (let day = 1; day <= 24; day += 1) items.push((await upload(`reward-${day}`)).json().item.id);

  expect(
    (
      await putOffers(
        items.map((itemId, index) => ({
          key: adventKey(2026, index + 1),
          kind: "button",
          status: "published",
          itemId,
          opensOn: `2026-12-${String(index + 1).padStart(2, "0")}`,
          closesOn: "2026-12-31"
        }))
      )
    ).statusCode
  ).toBe(200);

  return items;
};

const claim = async (
  key: string,
  options: {
    headers?: Record<string, string>;
    receipts?: string[];
    extra?: Record<string, unknown>;
  } = {}
) =>
  inject(await app(), {
    method: "POST",
    url: "/cosmetics/claims",
    headers: options.headers,
    payload: {
      key,
      receipts: options.receipts ?? [],
      ...options.extra
    }
  });

const at = (iso: string) => vi.setSystemTime(new Date(iso));

beforeAll(async () => {
  database = await createTestDatabase();
});
beforeEach(async () => {
  await database.reset();
  await seedUser(database.db, ADMIN);
  await seedUser(database.db, ALICE);
  await seedUser(database.db, BOB);
  await database.db.update(user).set({ role: "admin" }).where(eq(user.id, ADMIN));
  storage = mkdtempSync(join(tmpdir(), "nowly-cosmetics-"));
  vi.stubEnv("COSMETICS_LOCAL_DIR", storage);
  vi.stubEnv("COSMETIC_RECEIPT_SECRET", "test-receipt-secret");
  vi.stubEnv(
    "PRESENCE_SIGNING_PRIVATE_KEY",
    privateKey
      .export({
        format: "der",
        type: "pkcs8"
      })
      .toString("base64url")
  );
  vi.useFakeTimers({
    toFake: ["Date"]
  });
  at("2026-11-29T12:00:00Z");
  asVisitor();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});
afterAll(() => database.close());

describe("cosmetic packages in the admin", () => {
  it("refuses anyone without the cosmetics capability", async () => {
    mockSession.userId = ALICE;
    const response = await inject(await app(), {
      method: "POST",
      url: "/admin/cosmetics/items",
      payload: {
        package: pack("bat"),
        name: "Bat"
      }
    });
    expect(response.statusCode).toBe(403);
    asVisitor();
    expect((await inject(await app(), { url: "/admin/cosmetics/offers" })).statusCode).toBe(401);
  });

  it("lets the publishing script in with the API secret", async () => {
    vi.stubEnv("API_SECRET_KEY", "test-api-secret");
    const response = await inject(await app(), {
      method: "POST",
      url: "/admin/cosmetics/items",
      headers: { authorization: "Bearer test-api-secret" },
      payload: {
        package: pack("bat"),
        name: "Bat",
        translate: false
      }
    });
    expect(response.statusCode).toBe(201);
    expect(
      (
        await inject(await app(), {
          url: "/admin/cosmetics/items",
          headers: { authorization: "Bearer wrong" }
        })
      ).statusCode
    ).toBe(401);
  });

  it("refuses unsafe packages", async () => {
    for (const files of [
      { "style.css": "b { background: url(https://evil.test/x.png) }" },
      { "assets/a.png": "https://evil.test/a.png" },
      { "../x": "y" }
    ] as Record<string, string>[]) {
      asAdmin();
      const response = await inject(await app(), {
        method: "POST",
        url: "/admin/cosmetics/items",
        payload: {
          package: pack("bat", files),
          name: "Bat",
          translate: false
        }
      });
      expect(response.statusCode).toBe(400);
    }
  });

  it("stores a signed package under an unguessable path and versions a new upload", async () => {
    const first = (await upload("bat", { legendary: true })).json().item;
    expect(first.storageKey).toMatch(/^cosmetics\/companions\/2026_11_29_bat-[a-f0-9]{12}\/package\.json$/);
    expect(first.package.url).toBe(`http://localhost:3001/cosmetics/local/${first.storageKey}`);

    const body = readFileSync(join(storage, first.storageKey), "utf8");
    expect(sha256Base64Url(body)).toBe(first.package.sha256);
    const payload = canonicalJson(
      cosmeticSignedPayload({
        id: first.id,
        slug: "bat",
        version: 1,
        sha256: first.package.sha256,
        signedAt: first.package.signedAt
      })
    );
    expect(
      verify(
        "sha256",
        Buffer.from(payload),
        {
          key: createPublicKey(
            publicKey.export({
              format: "pem",
              type: "spki"
            })
          ),
          dsaEncoding: "ieee-p1363"
        },
        Buffer.from(first.package.signature, "base64url")
      )
    ).toBe(true);

    await putOffers([
      {
        key: "bat-key",
        kind: "button",
        status: "published",
        itemId: first.id,
        opensOn: "2026-11-01",
        closesOn: null
      }
    ]);

    const second = (await upload("bat")).json().item;
    expect(second).toMatchObject({
      id: first.id,
      version: 2
    });
    expect(second.storageKey).not.toBe(first.storageKey);

    const served = await inject(await app(), { url: `/cosmetics/local/${second.storageKey}` });
    expect(served.statusCode).toBe(200);
    expect((await inject(await app(), { url: "/cosmetics/local/cosmetics/../../secret" })).statusCode).toBe(404);
  });
});

describe("editing a package before release", () => {
  const items = async () => {
    asAdmin();
    const response = await inject(await app(), { url: "/admin/cosmetics/items" });
    asVisitor();
    return response.json().items as {
      id: string;
      version: number;
      released: boolean;
    }[];
  };
  const publish = (key: string, itemId: string, opensOn: string, extra: Record<string, unknown> = {}) =>
    putOffers([
      {
        key,
        kind: "button",
        status: "published",
        itemId,
        opensOn,
        closesOn: null,
        ...extra
      }
    ]);

  it("replaces a draft in place with the same id and version", async () => {
    const first = (await upload("bat")).json();
    expect(first.inPlace).toBe(false);
    asAdmin();
    const response = await inject(await app(), {
      method: "POST",
      url: "/admin/cosmetics/items",
      payload: {
        package: pack("bat", { "style.css": "b { color: red }" }),
        name: "The bat",
        translate: false
      }
    });
    asVisitor();
    const second = response.json();
    expect(second.inPlace).toBe(true);
    expect(second.item).toMatchObject({
      id: first.item.id,
      version: 1,
      released: false
    });
    expect(second.item.storageKey).not.toBe(first.item.storageKey);
    expect(second.item.package.sha256).not.toBe(first.item.package.sha256);
    expect(existsSync(join(storage, first.item.storageKey))).toBe(false);
    expect(sha256Base64Url(readFileSync(join(storage, second.item.storageKey), "utf8"))).toBe(second.item.package.sha256);
    expect((await items())[0]).toMatchObject({
      version: 1,
      released: false
    });
  });

  it("replaces a scheduled item in place, then bumps the version once it is public", async () => {
    const id = (await upload("bat")).json().item.id;
    expect((await publish("bat-key", id, "2026-12-10")).statusCode).toBe(200);
    expect((await upload("bat")).json()).toMatchObject({
      inPlace: true,
      item: { version: 1 }
    });
    at("2026-12-10T12:00:00Z");
    const bumped = (await upload("bat")).json();
    expect(bumped).toMatchObject({
      inPlace: false,
      item: {
        id,
        version: 2,
        released: true
      }
    });
  });

  it("treats an ended item as released", async () => {
    const id = (await upload("bat")).json().item.id;
    await publish("bat-key", id, "2026-11-01", { closesOn: "2026-11-02" });
    expect((await upload("bat")).json()).toMatchObject({
      inPlace: false,
      item: { version: 2 }
    });
  });

  it("treats a claimed item as released even when its offer is a draft", async () => {
    const id = (await upload("bat")).json().item.id;
    await publish("bat-key", id, "2026-11-01");
    const tokens = await tokenOf(ALICE);
    expect((await claim("bat-key", { headers: tokens })).statusCode).toBe(200);
    await putOffers([
      {
        key: "bat-key",
        kind: "button",
        status: "draft",
        itemId: id,
        opensOn: "2026-11-01",
        closesOn: null
      }
    ]);
    expect((await upload("bat")).json()).toMatchObject({
      inPlace: false,
      item: {
        version: 2,
        released: true,
        claims: 1
      }
    });
    expect((await items())[0].released).toBe(true);
  });

  it("ignores staff keys when judging release", async () => {
    const id = (await upload("bat")).json().item.id;
    await publish("bat-staff", id, "2026-11-01", {
      conditions: [{ type: "staff" }]
    });
    expect((await upload("bat")).json()).toMatchObject({
      inPlace: true,
      item: { version: 1 }
    });
  });

  it("lets an unclaimed key change its item", async () => {
    const a = (await upload("bat")).json().item.id;
    const b = (await upload("owl")).json().item.id;
    await publish("swap", a, "2026-12-20");
    const response = await publish("swap", b, "2026-12-20");
    expect(response.statusCode).toBe(200);
    expect(response.json().offers[0].itemId).toBe(b);
  });

  it("round trips manifest variants through an upload", async () => {
    const variants = [
      {
        id: "night",
        name: { en: "Night" },
        color: "#112233",
        variables: {}
      }
    ];
    asAdmin();
    const response = await inject(await app(), {
      method: "POST",
      url: "/admin/cosmetics/items",
      payload: {
        package: {
          ...pack("bat"),
          manifest: { ...pack("bat").manifest, variants }
        },
        name: "Bat",
        translate: false
      }
    });
    asVisitor();
    expect(response.statusCode).toBe(201);
    const item = response.json().item;
    expect(item.manifest.variants).toMatchObject([
      {
        id: "night",
        color: "#112233"
      }
    ]);
    expect(JSON.parse(readFileSync(join(storage, item.storageKey), "utf8")).manifest.variants[0].id).toBe("night");
  });

  it("serves a copy without variants to extensions older than 2.6.3", async () => {
    asAdmin();
    const uploaded = await inject(await app(), {
      method: "POST",
      url: "/admin/cosmetics/items",
      payload: {
        package: {
          ...pack("owl-legacy"),
          manifest: {
            ...pack("owl-legacy").manifest,
            variants: [
              {
                id: "night",
                name: { en: "Night" },
                color: "#112233",
                variables: {}
              }
            ]
          }
        },
        name: "Owl",
        translate: false
      }
    });
    asVisitor();
    const { item } = uploaded.json();
    expect((await publish("legacy-owl", item.id, "2026-01-01")).statusCode).toBe(200);
    at("2026-06-01T12:00:00Z");

    const old = (await claim("legacy-owl")).json().item.package;
    const current = (
      await claim("legacy-owl", {
        headers: { "x-nowly-version": "2.6.3" }
      })
    ).json().item.package;

    expect(current.sha256).toBe(item.package.sha256);
    expect(old.sha256).not.toBe(item.package.sha256);
    expect(old.signature).not.toBe(item.package.signature);

    const key = old.url.slice(old.url.lastIndexOf("cosmetics/"));
    const legacyBody = JSON.parse(readFileSync(join(storage, key), "utf8"));
    expect("variants" in legacyBody.manifest).toBe(false);
  });
});

describe("advent calendar", () => {
  it("opens door 1 only on December 1, then doors 1 and 2 on December 2", async () => {
    const items = await setUpAdvent();

    const alice = await tokenOf(ALICE);

    at("2026-12-01T09:00:00Z");
    expect((await claim(adventKey(2026, 2), { headers: alice })).json()).toEqual({ error: "NOT_OPEN" });
    expect((await claim(adventKey(2026, 24))).statusCode).toBe(403);
    const first = await claim(adventKey(2026, 1), { headers: alice });
    expect(first.statusCode).toBe(200);
    expect(first.json()).toMatchObject({
      key: "avent-2026-01",
      item: { id: items[0] },
      alreadyOwned: false
    });

    at("2026-12-02T09:00:00Z");
    expect((await claim(adventKey(2026, 2), { headers: alice })).statusCode).toBe(200);
    expect((await claim(adventKey(2026, 3), { headers: alice })).json()).toEqual({ error: "NOT_OPEN" });

    const bob = await tokenOf(BOB);
    expect((await claim(adventKey(2026, 1), { headers: bob })).statusCode).toBe(200);
  });

  it("opens doors at the local midnight of the user, never more than UTC+14 early", async () => {
    await setUpAdvent();
    at("2026-12-01T09:00:00Z");

    for (const extra of [
      { day: "2026-12-02" },
      { timeZone: "Pacific/Kiritimati" },
      { utcOffset: "840" }
    ])
      expect((await claim(adventKey(2026, 2), { extra })).statusCode).toBe(400);

    const headers = {
      date: "Wed, 02 Dec 2026 12:00:00 GMT",
      "x-time-zone": "Pacific/Kiritimati"
    };
    expect(
      (
        await claim(adventKey(2026, 2), {
          headers,
          extra: { utcOffset: -300 }
        })
      ).json()
    ).toEqual({ error: "NOT_OPEN" });
    expect(
      (
        await claim(adventKey(2026, 2), {
          extra: { utcOffset: 840 }
        })
      ).json()
    ).toEqual({ error: "NOT_OPEN" });
    expect(
      (
        await claim(adventKey(2026, 2), {
          extra: { utcOffset: 1440 }
        })
      ).json()
    ).toEqual({ error: "NOT_OPEN" });

    at("2026-12-01T10:00:00Z");
    expect(
      (
        await claim(adventKey(2026, 2), {
          extra: { utcOffset: 840 }
        })
      ).statusCode
    ).toBe(200);
    expect(
      (
        await claim(adventKey(2026, 3), {
          extra: { utcOffset: 1440 }
        })
      ).json()
    ).toEqual({ error: "NOT_OPEN" });

    at("2026-12-01T05:00:00Z");
    expect(
      (
        await claim(adventKey(2026, 1), {
          headers: await tokenOf(BOB),
          extra: { utcOffset: -300 }
        })
      ).statusCode
    ).toBe(200);
  });

  it("tells the states of the doors without the rewards", async () => {
    await setUpAdvent();
    at("2026-12-02T09:00:00Z");
    const response = await inject(await app(), { url: `/cosmetics/offers?keys=${[1, 2, 3, 99].map((day) => adventKey(2026, day)).join(",")}&offset=60` });
    expect(response.json().offers).toEqual([
      {
        key: "avent-2026-01",
        state: "open"
      },
      {
        key: "avent-2026-02",
        state: "open"
      },
      {
        key: "avent-2026-03",
        state: "upcoming"
      }
    ]);
    expect(response.body).not.toContain("reward");
  });

  it("closes every door after the last day", async () => {
    await setUpAdvent();
    at("2027-01-01T09:00:00Z");
    expect((await claim(adventKey(2026, 5))).json()).toEqual({ error: "NOT_OPEN" });
  });
});

describe("claims", () => {
  const giftOffer = (itemId: string, extra: Record<string, unknown> = {}) => ({
    key: "peter-au-schnock",
    kind: "gift",
    status: "published",
    itemId,
    opensOn: "2026-11-29",
    closesOn: null,
    title: { en: "A gift" },
    ...extra
  });

  it("returns the same item twice to an account and keeps one claim", async () => {
    const itemId = (await upload("bat")).json().item.id;
    await putOffers([giftOffer(itemId)]);
    const alice = await tokenOf(ALICE);
    await claim("peter-au-schnock", { headers: alice });
    const again = await claim("peter-au-schnock", { headers: alice });
    expect(again.json()).toMatchObject({
      alreadyOwned: true,
      item: { id: itemId },
      receipt: null
    });
    expect(await database.db.select().from(cosmeticClaim).where(eq(cosmeticClaim.userId, ALICE))).toHaveLength(1);
  });

  it("hides drafts, retired items and unknown keys", async () => {
    const itemId = (await upload("bat")).json().item.id;
    await putOffers([giftOffer(itemId, { status: "draft" })]);
    expect((await claim("peter-au-schnock")).json()).toEqual({ error: "UNKNOWN_OFFER" });
    expect((await inject(await app(), { url: "/cosmetics/current" })).json().gifts).toEqual([]);

    await putOffers([giftOffer(itemId)]);
    expect((await inject(await app(), { url: "/cosmetics/current" })).json().gifts).toEqual([
      {
        key: "peter-au-schnock",
        title: { en: "A gift" },
        state: "open"
      }
    ]);

    asAdmin();
    await inject(await app(), {
      method: "PATCH",
      url: `/admin/cosmetics/items/${itemId}`,
      payload: { retired: true }
    });
    asVisitor();
    expect((await claim("peter-au-schnock")).statusCode).toBe(404);
  });

  it("asks to sign in when the offer needs an account", async () => {
    const itemId = (await upload("bat")).json().item.id;
    await putOffers([
      giftOffer(itemId, {
        conditions: [{ type: "signedIn" }]
      })
    ]);
    expect((await claim("peter-au-schnock")).json()).toEqual({ error: "SIGN_IN_REQUIRED" });
    expect((await claim("peter-au-schnock", { headers: await tokenOf(ALICE) })).statusCode).toBe(200);
    expect(
      (
        await claim("peter-au-schnock", {
          headers: { authorization: "Bearer forged" }
        })
      ).statusCode
    ).toBe(401);
  });

  it("checks a prefix condition with an account or with genuine receipts", async () => {
    const [door, theme] = [(await upload("door")).json().item.id, (await upload("theme")).json().item.id];
    await putOffers([
      {
        key: "avent-2026-01",
        kind: "button",
        status: "published",
        itemId: door,
        opensOn: "2026-11-29",
        closesOn: null
      },
      giftOffer(theme, {
        key: "noel-2026",
        conditions: [
          {
            type: "claimedPrefix",
            prefix: "avent-2026-"
          }
        ]
      })
    ]);
    expect((await claim("noel-2026")).json()).toEqual({ error: "CONDITION_NOT_MET" });

    const { receipt } = (await claim("avent-2026-01")).json();
    expect(typeof receipt).toBe("string");
    expect(
      (
        await claim("noel-2026", {
          receipts: [receipt]
        })
      ).statusCode
    ).toBe(200);

    const [payload] = receipt.split(".");
    const forged = `${Buffer.from(Buffer.from(payload, "base64url").toString().replace("avent-2026-01", "avent-2026-02")).toString("base64url")}.${receipt.split(".")[1]}`;
    expect(
      (
        await claim("noel-2026", {
          receipts: [forged]
        })
      ).json()
    ).toEqual({ error: "CONDITION_NOT_MET" });

    const alice = await tokenOf(ALICE);
    await claim("avent-2026-01", { headers: alice });
    expect((await claim("noel-2026", { headers: alice })).statusCode).toBe(200);
  });

  it("grants a boosting offer only to an account whose Discord member boosts the server", async () => {
    const itemId = (await upload("boost")).json().item.id;
    await putOffers([
      giftOffer(itemId, {
        key: "server-boost-test",
        conditions: [{ type: "boosting" }]
      })
    ]);
    await database.db.update(user).set({ discordId: "111111111" }).where(eq(user.id, ALICE));
    await database.db.update(user).set({ discordId: "222222222" }).where(eq(user.id, BOB));
    boosters.add("111111111");

    expect((await claim("server-boost-test")).json()).toEqual({ error: "SIGN_IN_REQUIRED" });
    expect((await claim("server-boost-test", { headers: await tokenOf(BOB) })).json()).toEqual({ error: "CONDITION_NOT_MET" });
    expect((await claim("server-boost-test", { headers: await tokenOf(ALICE) })).statusCode).toBe(200);
  });

  it("moves anonymous receipts to the first account only, then exports and erases them", async () => {
    const itemId = (await upload("bat")).json().item.id;
    await putOffers([giftOffer(itemId)]);
    const { receipt } = (await claim("peter-au-schnock")).json();
    const alice = await tokenOf(ALICE);

    const imported = await inject(await app(), {
      method: "POST",
      url: "/cosmetics/locker/receipts",
      headers: alice,
      payload: {
        receipts: [receipt, "junk.junk"]
      }
    });
    expect(imported.json()).toMatchObject({
      imported: 1,
      claims: [
        {
          key: "peter-au-schnock",
          item: { id: itemId }
        }
      ]
    });

    const bob = await tokenOf(BOB);
    expect(
      (
        await inject(await app(), {
          method: "POST",
          url: "/cosmetics/locker/receipts",
          headers: bob,
          payload: {
            receipts: [receipt]
          }
        })
      ).json().imported
    ).toBe(0);
    expect(
      (
        await inject(await app(), {
          url: "/cosmetics/locker",
          headers: bob
        })
      ).json().claims
    ).toEqual([]);

    mockSession.userId = ALICE;
    const exported = await inject(await app(), { url: "/me/export" });
    expect(exported.json().cosmeticClaims).toEqual([
      expect.objectContaining({
        key: "peter-au-schnock",
        itemId
      })
    ]);

    await deleteAccountData(ALICE);
    expect(await database.db.select().from(cosmeticClaim)).toEqual([]);
  });

  it("keeps staff previews out of sight of everyone else", async () => {
    const itemId = (await upload("bat")).json().item.id;
    await putOffers([
      giftOffer(itemId, {
        key: "preview-bat",
        conditions: [{ type: "staff" }]
      })
    ]);
    expect((await inject(await app(), { url: "/cosmetics/current" })).json().gifts).toEqual([]);
    expect((await claim("preview-bat", { headers: await tokenOf(ALICE) })).json()).toEqual({ error: "CONDITION_NOT_MET" });

    const admin = await tokenOf(ADMIN);
    expect(
      (
        await inject(await app(), {
          url: "/cosmetics/current",
          headers: admin
        })
      ).json().gifts
    ).toHaveLength(1);
    expect((await claim("preview-bat", { headers: admin })).statusCode).toBe(200);
  });

  it("refuses to delete a claimed offer", async () => {
    const itemId = (await upload("bat")).json().item.id;
    await putOffers([giftOffer(itemId)]);
    await claim("peter-au-schnock");
    asAdmin();
    expect(
      (
        await inject(await app(), {
          method: "DELETE",
          url: "/admin/cosmetics/offers/peter-au-schnock"
        })
      ).statusCode
    ).toBe(409);
  });

  it("derives rarity from legendary when omitted and keeps both synced on patch", async () => {
    const first = (await upload("bat", { legendary: true })).json().item;
    expect(first).toMatchObject({
      legendary: true,
      rarity: "legendary"
    });

    asAdmin();
    const patched = await inject(await app(), {
      method: "PATCH",
      url: `/admin/cosmetics/items/${first.id}`,
      payload: { rarity: "exclusive" }
    });
    expect(patched.statusCode).toBe(200);
    asVisitor();

    asAdmin();
    const items = (await inject(await app(), { url: "/admin/cosmetics/items" })).json().items as {
      id: string;
      legendary: boolean;
      rarity: string;
    }[];
    asVisitor();
    expect(items.find(({ id }) => id === first.id)).toMatchObject({
      legendary: false,
      rarity: "exclusive"
    });

    expect((await upload("bat")).json().item).toMatchObject({
      legendary: false,
      rarity: "exclusive"
    });

    asAdmin();
    const stale = await inject(await app(), {
      method: "PATCH",
      url: `/admin/cosmetics/items/${first.id}`,
      payload: { legendary: false }
    });
    expect(stale.statusCode).toBe(200);
    expect(
      (
        (await inject(await app(), { url: "/admin/cosmetics/items" })).json().items as {
          id: string;
        }[]
      ).find(({ id }) => id === first.id)
    ).toMatchObject({
      legendary: false,
      rarity: "exclusive"
    });
    asVisitor();
  });
});