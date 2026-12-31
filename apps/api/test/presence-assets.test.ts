import { adminAuditEvent } from "@nowly/database/schema/admin";
import { user } from "@nowly/database/schema/auth";
import { presence, presenceVersion } from "@nowly/database/schema/presence";
import { eq } from "drizzle-orm";
import { generateKeyPairSync } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { creatorImages } from "./creator-images.fixture";
import { createTestDatabase, seedUser, type TestDatabase } from "./database";
import { inject, mount } from "./http";

const mockSession = vi.hoisted(() => ({ userId: null as string | null }));
const storage = vi.hoisted(() => ({
  enabled: true,
  commands: [] as Array<{
    name: string;
    input: Record<string, unknown>;
  }>
}));

vi.mock("@/features/auth/better-auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn(async () => (mockSession.userId ? { user: { id: mockSession.userId } } : null)) }
  })
}));

vi.mock("@/shared/object-storage", () => ({
  hasObjectStorage: () => storage.enabled,
  objectStorage: () => ({
    send: vi.fn(
      async (command: {
        constructor: {
          name: string;
        };
        input: Record<string, unknown>;
      }) => {
        storage.commands.push({
          name: command.constructor.name,
          input: command.input
        });
        return {};
      }
    )
  }),
  publicObjectUrl: (key: string) => `https://cdn.test/${key}`
}));

const ADMIN = "admin-1";
const MODERATOR = "moderator-1";
const MEMBER = "member-1";
const REPO = "/repos/nowly-presence/presences";

let database: TestDatabase;
let images: Awaited<ReturnType<typeof creatorImages>>;

const github = {
  calls: [] as Array<{
    method: string;
    path: string;
    body: Record<string, unknown> | undefined;
  }>
};
const cloudflare = {
  calls: [] as Array<{
    url: string;
    body: unknown;
  }>
};

const json = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });

const fakeFetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const url = new URL(String(input));
  const method = init?.method ?? "GET";
  const body = typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : undefined;
  const path = decodeURIComponent(url.pathname);

  if (url.hostname === "api.cloudflare.com") {
    cloudflare.calls.push({
      url: String(input),
      body
    });
    return json(200, { success: true });
  }

  if (url.hostname !== "api.github.com") return json(500, { message: `unexpected ${method} ${url}` });

  github.calls.push({ method, path, body });

  if (method === "POST" && path.startsWith("/app/installations/")) return json(201, { token: "installation-token" });
  if (method === "GET" && path === `${REPO}/git/ref/heads/stable`) return json(200, {
    object: { sha: "base" }
  });
  if (method === "GET" && path === `${REPO}/git/commits/base`) return json(200, {
    tree: { sha: "tree" }
  });
  if (method === "GET" && path === `${REPO}/git/trees/tree`) {
    return json(200, {
      tree: [
        {
          path: "src/F/Faceit/metadata.json",
          type: "blob"
        },
        {
          path: "src/F/Faceit/assets",
          type: "tree"
        },
        {
          path: "src/F/Faceit/assets/logo.png",
          type: "blob"
        },
        {
          path: "src/F/Faceit/assets/logo.webp",
          type: "blob"
        }
      ]
    });
  }
  if (method === "POST" && path === `${REPO}/git/blobs`) return json(201, { sha: "blob" });
  if (method === "POST" && path === `${REPO}/git/trees`) return json(201, { sha: "new-tree" });
  if (method === "POST" && path === `${REPO}/git/commits`) return json(201, { sha: "commit-sha" });
  if (method === "PATCH" && path === `${REPO}/git/refs/heads/stable`) return json(200, {});

  return json(500, { message: `unexpected ${method} ${path}` });
};

const signingKey = generateKeyPairSync("rsa", { modulusLength: 2048 })
  .privateKey.export({
    type: "pkcs8",
    format: "pem"
  })
  .toString();

const app = async () => mount("/admin", (await import("@/features/admin/admin.routes")).adminRoutes);

const asSession = async (userId: string, request: Parameters<typeof inject>[1]) => {
  mockSession.userId = userId;
  const response = await inject(await app(), request);
  mockSession.userId = null;
  return response;
};

beforeAll(async () => {
  database = await createTestDatabase();
  images = await creatorImages();
});

beforeEach(async () => {
  await database.reset();
  storage.enabled = true;
  storage.commands = [];
  github.calls = [];
  cloudflare.calls = [];
  vi.stubEnv("NOLO_APP_ID", "1");
  vi.stubEnv("NOLO_INSTALLATION_ID", "2");
  vi.stubEnv("NOLO_PRIVATE_KEY", signingKey);
  vi.stubEnv("NOLO_BASE_BRANCH", "stable");
  vi.stubEnv("R2_ACCOUNT_ID", "account-id");
  vi.stubEnv("R2_ACCESS_KEY_ID", "r2-key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "r2-secret");
  vi.stubGlobal("fetch", vi.fn(fakeFetch));

  for (const id of [ADMIN, MODERATOR, MEMBER]) await seedUser(database.db, id);

  await database.db.update(user).set({ role: "admin" }).where(eq(user.id, ADMIN));
  await database.db.update(user).set({ role: "moderator" }).where(eq(user.id, MODERATOR));

  await database.db.insert(presence).values({
    slug: "faceit",
    metadata: {
      name: "Faceit",
      author: {
        name: "zzuluu",
        github: "zzuluu"
      },
      color: "#FF5500"
    },
    version: "1.0.0"
  });
  await database.db.insert(presenceVersion).values({
    slug: "faceit",
    version: "1.0.0",
    changelog: JSON.stringify({ "en-US": "First release." }),
    author: "zzuluu",
    authorGithub: "zzuluu",
    versionType: "new"
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(() => database.close());

describe("Presence assets", { timeout: 20_000 }, () => {
  it("commits the image with Nolo, uploads it and publishes a patch version", async () => {
    vi.stubEnv("CLOUDFLARE_API_TOKEN", "cf-token");
    vi.stubEnv("CLOUDFLARE_ZONE_ID", "cf-zone");

    const response = await asSession(ADMIN, {
      method: "PUT",
      url: "/admin/presences/faceit/assets/logo",
      payload: { image: images.logo }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      slug: "faceit",
      kind: "logo",
      fileName: "logo.png",
      version: "1.0.1",
      commit: "commit-sha"
    });

    const blob = github.calls.find((call) => call.method === "POST" && call.path === `${REPO}/git/blobs`);
    expect(typeof blob?.body?.content).toBe("string");
    expect(blob?.body?.encoding).toBe("base64");

    const tree = github.calls.find((call) => call.method === "POST" && call.path === `${REPO}/git/trees`);
    expect(tree?.body).toMatchObject({
      base_tree: "tree",
      tree: [
        {
          path: "src/F/Faceit/assets/logo.png",
          mode: "100644",
          type: "blob",
          sha: "blob"
        },
        {
          path: "src/F/Faceit/assets/logo.webp",
          sha: null
        }
      ]
    });
    const commit = github.calls.find((call) => call.method === "POST" && call.path === `${REPO}/git/commits`);
    expect(commit?.body).toMatchObject({
      message: "chore(faceit): update the logo",
      tree: "new-tree",
      parents: ["base"]
    });
    expect(github.calls.at(-1)).toMatchObject({
      method: "PATCH",
      path: `${REPO}/git/refs/heads/stable`,
      body: {
        sha: "commit-sha",
        force: false
      }
    });

    expect(storage.commands.map((command) => command.input.Key)).toEqual([
      "presences/faceit/assets/logo.png",
      "presences/faceit/versions/1.0.1/assets/logo.png"
    ]);
    expect(storage.commands[0]?.input).toMatchObject({
      ContentType: "image/png",
      CacheControl: "public, max-age=3600"
    });
    expect(storage.commands[1]?.input).toMatchObject({
      ContentType: "image/png",
      CacheControl: "public, max-age=31536000, immutable"
    });
    expect(cloudflare.calls).toMatchObject([
      {
        url: "https://api.cloudflare.com/client/v4/zones/cf-zone/purge_cache",
        body: {
          files: ["https://cdn.nowly.me/presences/faceit/assets/logo.png"]
        }
      }
    ]);

    const [row] = await database.db.select().from(presence).where(eq(presence.slug, "faceit"));
    expect(row?.version).toBe("1.0.1");
    expect(row?.metadata).toMatchObject({
      name: "Faceit",
      version: "1.0.1"
    });
    const versions = await database.db.select().from(presenceVersion).where(eq(presenceVersion.slug, "faceit"));
    expect(versions.map((version) => version.version).sort()).toEqual(["1.0.0", "1.0.1"]);
    const latest = versions.find((version) => version.version === "1.0.1");
    expect(JSON.parse(latest?.changelog ?? "{}")["en-US"]).toBe("Updated the logo.");
    expect(latest).toMatchObject({
      author: "zzuluu",
      authorGithub: "zzuluu",
      versionType: "patch",
      changedFiles: JSON.stringify(["assets/logo.png"])
    });
    const audits = await database.db.select().from(adminAuditEvent);
    expect(audits.map((event) => [event.action, event.targetId])).toEqual([["presence.asset.update", "faceit"]]);
    expect(audits[0]?.details).toMatchObject({
      kind: "logo",
      fileName: "logo.png",
      commit: "commit-sha",
      version: "1.0.1"
    });
  });

  it("requires the publish capability and refuses an unknown presence", async () => {
    expect(
      (
        await asSession(MEMBER, {
          method: "PUT",
          url: "/admin/presences/faceit/assets/logo",
          payload: { image: images.logo }
        })
      ).statusCode
    ).toBe(403);
    expect(
      (
        await asSession(MODERATOR, {
          method: "PUT",
          url: "/admin/presences/faceit/assets/logo",
          payload: { image: images.logo }
        })
      ).statusCode
    ).toBe(403);

    const missing = await asSession(ADMIN, {
      method: "PUT",
      url: "/admin/presences/missing/assets/logo",
      payload: { image: images.logo }
    });
    expect(missing.statusCode).toBe(404);
    expect(missing.json().error).toBe("PRESENCE_NOT_FOUND");
    expect(github.calls).toEqual([]);
  });

  it("rejects an image with the wrong specs before committing anything", async () => {
    const response = await asSession(ADMIN, {
      method: "PUT",
      url: "/admin/presences/faceit/assets/icon",
      payload: { image: images.logo }
    });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({
      error: "INVALID_IMAGE",
      reason: "dimensions"
    });
    expect(github.calls).toEqual([]);
    expect(storage.commands).toEqual([]);
  });
});