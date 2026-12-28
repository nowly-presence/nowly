import { adminAuditEvent } from "@nowly/database/schema/admin";
import { user } from "@nowly/database/schema/auth";
import { presenceSubmission } from "@nowly/database/schema/creator";
import { eq } from "drizzle-orm";
import { generateKeyPairSync } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDatabase, seedUser, type TestDatabase } from "./database";
import { inject, mount } from "./http";

const mockSession = vi.hoisted(() => ({ userId: null as string | null }));

vi.mock("@/features/auth/better-auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn(async () => (mockSession.userId ? { user: { id: mockSession.userId } } : null)) }
  })
}));

const MODERATOR = "moderator-1";
const USER = "user-1";
const REPO = "/repos/nowly-presence/presences";
const PR = 63;
const HEAD_SHA = "9877f5828866478aab572737139f49ebab221cbd";
const METADATA = {
  name: "Faceit",
  author: {
    name: "zzuluu",
    github: "zzuluu"
  },
  url: ["faceit.com", "www.faceit.com"],
  color: "#FF5500",
  category: "gaming",
  description: {
    "en-US": "Show your FACEIT matches on Discord.",
    "fr-FR": "Affichez vos matchs FACEIT sur Discord."
  }
};

const pull = (number: number, overrides: Record<string, unknown> = {}) => ({
  number,
  title: number === PR ? "add faceit presence" : "feat(faceit): add Faceit from the creator",
  body: "Adds a Discord Rich Presence for FACEIT.",
  state: "open",
  draft: false,
  merged_at: null,
  html_url: `https://github.com/nowly-presence/presences/pull/${number}`,
  created_at: "2026-12-23T17:28:14Z",
  updated_at: "2026-12-28T02:20:27Z",
  additions: 1053,
  deletions: 0,
  changed_files: 9,
  user: {
    login: "zzuluu",
    avatar_url: "https://avatars.githubusercontent.com/u/1?v=4"
  },
  labels: [{ name: "new" }],
  head: {
    sha: HEAD_SHA,
    ref: "stable",
    repo: { full_name: "zzuluu/presences" }
  },
  base: { ref: "stable" },
  ...overrides
});

const github = {
  calls: [] as Array<{
    method: string;
    path: string;
    body: Record<string, unknown> | undefined;
  }>,
  pulls: [
    pull(PR),
    pull(42)
  ],
  detail: pull(PR, {
    additions: 1053,
    deletions: 0,
    changed_files: 9
  }) as Record<string, unknown>,
  files: [
    {
      filename: "src/F/Faceit/metadata.json",
      status: "added",
      additions: 60,
      deletions: 0,
      patch: '@@ -0,0 +1,60 @@\n+{"name":"Faceit"}'
    },
    {
      filename: "src/F/Faceit/presence.ts",
      status: "modified",
      additions: 10,
      deletions: 2,
      patch: "@@ -1 +1 @@\n-old\n+new"
    },
    {
      filename: "src/F/Faceit/old.ts",
      status: "removed",
      additions: 0,
      deletions: 5
    },
    {
      filename: "src/F/Faceit/new.ts",
      previous_filename: "src/F/Faceit/old-name.ts",
      status: "renamed",
      additions: 1,
      deletions: 1
    }
  ],
  comments: [
    {
      id: 10,
      user: {
        login: "maintainer",
        avatar_url: null
      },
      body: "Thanks for the pull request!",
      created_at: "2026-12-24T10:00:00Z",
      html_url: "https://github.com/nowly-presence/presences/pull/63#issuecomment-10"
    }
  ],
  reviews: [
    {
      id: 20,
      user: {
        login: "reviewer",
        avatar_url: null
      },
      body: "Please add the missing locales.",
      state: "CHANGES_REQUESTED",
      submitted_at: "2026-12-25T10:00:00Z"
    },
    {
      id: 21,
      user: {
        login: "reviewer",
        avatar_url: null
      },
      body: "",
      state: "COMMENTED",
      submitted_at: "2026-12-25T11:00:00Z"
    }
  ],
  ai: "ok" as "ok" | "fail"
};

const json = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });

const fakeFetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const url = new URL(String(input));
  const method = init?.method ?? "GET";
  const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
  const path = decodeURIComponent(url.pathname);

  if (url.hostname === "api.cloudflare.com") {
    if (github.ai === "fail") return json(500, { success: false });

    return json(200, {
      success: true,
      result: { response: JSON.stringify({ comment: "Hi! Please add the missing locales before we can merge this pull request." }) }
    });
  }

  github.calls.push({
    method,
    path: `${path}${url.search}`,
    body
  });

  if (path.startsWith("/app/installations/")) return json(201, { token: "installation-token" });
  if (method === "GET" && path === `${REPO}/pulls` && url.searchParams.get("state") === "open") return json(200, github.pulls);
  if (method === "POST" && path === `${REPO}/pulls/${PR}/reviews`) return json(200, { id: 99 });
  if (method === "POST" && path === `${REPO}/issues/${PR}/comments`) return json(201, { id: 100 });
  if (method === "PATCH" && path === `${REPO}/pulls/${PR}`) return json(200, {});

  if (method === "GET" && path === `${REPO}/pulls/${PR}`) return "number" in github.detail ? json(200, github.detail) : json(404, { message: "Not Found" });
  if (method === "GET" && path === `${REPO}/pulls/${PR}/files`) return json(200, url.searchParams.get("page") === "1" ? github.files : []);
  if (method === "GET" && path === `${REPO}/pulls/${PR}/commits`) {
    return json(200, [
      {
        sha: HEAD_SHA,
        html_url: `https://github.com/nowly-presence/presences/commit/${HEAD_SHA}`,
        commit: {
          message: "add faceit presence\n\nwith details",
          author: {
            name: "zzuluu",
            date: "2026-12-23T17:00:00Z"
          }
        },
        author: {
          login: "zzuluu",
          avatar_url: null
        }
      }
    ]);
  }
  if (method === "GET" && path === `${REPO}/issues/${PR}/comments`) return json(200, github.comments);
  if (method === "GET" && path === `${REPO}/pulls/${PR}/reviews`) return json(200, github.reviews);
  if (method === "GET" && path === `${REPO}/contents/src/F/Faceit/metadata.json`) {
    return json(200, {
      content: Buffer.from(JSON.stringify(METADATA)).toString("base64"),
      encoding: "base64"
    });
  }

  return json(500, { message: `unexpected ${method} ${path}${url.search}` });
};

let database: TestDatabase;

const app = async () => mount("/", (await import("@/features/presence-pulls/presence-pulls.routes")).presencePullsRoutes);

const asModerator = { cookie: "session=moderator" };

const signingKey = generateKeyPairSync("rsa", { modulusLength: 2048 })
  .privateKey.export({
    type: "pkcs8",
    format: "pem"
  })
  .toString();

const resetGithub = () => {
  github.calls = [];
  github.pulls = [
    pull(PR),
    pull(42)
  ];
  github.detail = pull(PR);
  github.ai = "ok";
};

beforeAll(async () => {
  database = await createTestDatabase();
});
beforeEach(async () => {
  vi.stubEnv("NOLO_APP_ID", "1");
  vi.stubEnv("NOLO_INSTALLATION_ID", "2");
  vi.stubEnv("NOLO_PRIVATE_KEY", signingKey);
  vi.stubEnv("WORKERS_AI_API_TOKEN", "workers-token");
  vi.stubEnv("R2_ACCOUNT_ID", "account-id");
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
  resetGithub();
  mockSession.userId = null;
  await database.reset();
  await seedUser(database.db, MODERATOR);
  await seedUser(database.db, USER);
  await database.db.update(user).set({ role: "moderator" }).where(eq(user.id, MODERATOR));
  await database.db.insert(presenceSubmission).values({
    id: "a1b2c3d4e5f6a7b8c9d0e1f2",
    draftId: "abcd1234",
    authorId: USER,
    kind: "create",
    slug: "faceit",
    status: "in_progress",
    revision: 1,
    prNumber: 42,
    prUrl: "https://github.com/nowly-presence/presences/pull/42"
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
afterAll(() => database.close());

describe("Presence pull requests", { timeout: 15_000 }, () => {
  it("requires the review capability", async () => {
    mockSession.userId = USER;
    const response = await inject(await app(), { url: "/presence-pulls" });

    expect(response.statusCode).toBe(403);
    expect(github.calls).toEqual([]);
  });

  it("lists open pull requests that are not linked to a creator submission", async () => {
    mockSession.userId = MODERATOR;
    const response = await inject(await app(), { url: "/presence-pulls" });

    expect(response.statusCode).toBe(200);
    expect(response.json().items).toEqual([
      {
        number: PR,
        title: "add faceit presence",
        url: "https://github.com/nowly-presence/presences/pull/63",
        state: "open",
        author: {
          login: "zzuluu",
          avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4"
        },
        labels: ["new"],
        createdAt: "2026-12-23T17:28:14Z",
        updatedAt: "2026-12-28T02:20:27Z"
      }
    ]);
  });

  it("reads the pull request files, commits, conversation and metadata", async () => {
    mockSession.userId = MODERATOR;
    const response = await inject(await app(), { url: `/presence-pulls/${PR}` });

    expect(response.statusCode).toBe(200);
    const detail = response.json();

    expect(detail.headSha).toBe(HEAD_SHA);
    expect(detail.presence).toEqual({
      name: "Faceit",
      slug: "faceit",
      folder: "src/F/Faceit",
      description: "Show your FACEIT matches on Discord.",
      longDescription: null,
      category: "gaming",
      color: "#FF5500",
      domains: ["faceit.com", "www.faceit.com"],
      authorName: "zzuluu",
      authorGithub: "zzuluu",
      assets: {
        thumbnail: `https://raw.githubusercontent.com/nowly-presence/presences/${HEAD_SHA}/src/F/Faceit/assets/thumbnail.jpg`,
        logo: `https://raw.githubusercontent.com/nowly-presence/presences/${HEAD_SHA}/src/F/Faceit/assets/logo.png`,
        icon: `https://raw.githubusercontent.com/nowly-presence/presences/${HEAD_SHA}/src/F/Faceit/assets/icon.png`
      }
    });
    expect(detail.files.map((file: { path: string; status: string; previousPath: string | null }) => [file.path, file.status, file.previousPath])).toEqual([
      ["src/F/Faceit/metadata.json", "added", null],
      ["src/F/Faceit/presence.ts", "modified", null],
      ["src/F/Faceit/old.ts", "removed", null],
      ["src/F/Faceit/new.ts", "renamed", "src/F/Faceit/old-name.ts"]
    ]);
    expect(detail.commits[0]).toMatchObject({
      shortSha: HEAD_SHA.slice(0, 7),
      message: "add faceit presence\n\nwith details",
      authorLogin: "zzuluu"
    });
    expect(detail.thread.map((entry: { kind: string; body: string }) => [entry.kind, entry.body])).toEqual([
      ["comment", "Thanks for the pull request!"],
      ["review", "Please add the missing locales."]
    ]);
  });

  it("returns 404 when the pull request does not exist", async () => {
    mockSession.userId = MODERATOR;
    github.detail = {};
    const response = await inject(await app(), { url: `/presence-pulls/${PR}` });

    expect(response.statusCode).toBe(404);
    expect(response.json().error).toBe("PULL_NOT_FOUND");
  });

  it("rewrites the reviewer text with the AI for the preview", async () => {
    mockSession.userId = MODERATOR;
    const response = await inject(await app(), {
      method: "POST",
      url: `/presence-pulls/${PR}/preview`,
      payload: {
        verdict: "request_changes",
        message: "add les locales manquantes"
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      comment: "Hi! Please add the missing locales before we can merge this pull request.",
      rewritten: true
    });
  });

  it("falls back to the reviewer text when the AI is unavailable", async () => {
    mockSession.userId = MODERATOR;
    github.ai = "fail";
    const response = await inject(await app(), {
      method: "POST",
      url: `/presence-pulls/${PR}/preview`,
      payload: {
        verdict: "comment",
        message: "Please fix the typo."
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      comment: "Please fix the typo.",
      rewritten: false
    });
  });

  it("rejects an empty comment review before calling the AI", async () => {
    mockSession.userId = MODERATOR;
    const response = await inject(await app(), {
      method: "POST",
      url: `/presence-pulls/${PR}/preview`,
      payload: {
        verdict: "comment",
        message: "   "
      }
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error).toBe("INVALID_REVIEW");
  });

  it("requests changes as a GitHub review and records the action", async () => {
    mockSession.userId = MODERATOR;
    const response = await inject(await app(), {
      method: "POST",
      url: `/presence-pulls/${PR}/reviews`,
      payload: {
        verdict: "request_changes",
        comment: "Please add the missing locales.",
        headSha: HEAD_SHA
      }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      ok: true,
      verdict: "request_changes"
    });
    const review = github.calls.find((call) => call.method === "POST" && call.path === `${REPO}/pulls/${PR}/reviews`);
    expect(review?.body).toEqual({
      event: "REQUEST_CHANGES",
      body: "Please add the missing locales.",
      commit_id: HEAD_SHA
    });
    const events = await database.db.select().from(adminAuditEvent);
    expect(events.map((event) => [event.action, event.targetType, event.targetId])).toEqual([
      [
        "presence-pull.review",
        "presence-pull",
        String(PR)
      ]
    ]);
    expect(events[0]?.details).toEqual({
      verdict: "request_changes",
      headSha: HEAD_SHA,
      commented: true
    });
  });

  it("approves as a GitHub review without merging", async () => {
    mockSession.userId = MODERATOR;
    const response = await inject(await app(), {
      method: "POST",
      url: `/presence-pulls/${PR}/reviews`,
      payload: {
        verdict: "approve",
        comment: "",
        headSha: HEAD_SHA
      }
    });

    expect(response.statusCode).toBe(200);
    const review = github.calls.find((call) => call.method === "POST" && call.path === `${REPO}/pulls/${PR}/reviews`);
    expect(review?.body).toEqual({
      event: "APPROVE",
      commit_id: HEAD_SHA
    });
    expect(github.calls.some((call) => call.path.endsWith("/merge"))).toBe(false);
    expect(github.calls.some((call) => call.method === "PATCH" && call.path === `${REPO}/pulls/${PR}`)).toBe(false);
  });

  it("closes a rejected pull request and posts the reason as a comment", async () => {
    mockSession.userId = MODERATOR;
    const response = await inject(await app(), {
      method: "POST",
      url: `/presence-pulls/${PR}/reviews`,
      payload: {
        verdict: "reject",
        comment: "This site is not allowed on Nowly.",
        headSha: HEAD_SHA
      }
    });

    expect(response.statusCode).toBe(200);
    const commentCall = github.calls.find((call) => call.method === "POST" && call.path === `${REPO}/issues/${PR}/comments`);
    const closeCall = github.calls.find((call) => call.method === "PATCH" && call.path === `${REPO}/pulls/${PR}`);
    expect(commentCall?.body).toEqual({ body: "This site is not allowed on Nowly." });
    expect(closeCall?.body).toEqual({ state: "closed" });
    expect(github.calls.findIndex((call) => call.path === `${REPO}/issues/${PR}/comments`)).toBeLessThan(
      github.calls.findIndex((call) => call.path === `${REPO}/pulls/${PR}` && call.method === "PATCH")
    );
  });

  it("refuses a review when the pull request head changed", async () => {
    mockSession.userId = MODERATOR;
    const response = await inject(await app(), {
      method: "POST",
      url: `/presence-pulls/${PR}/reviews`,
      payload: {
        verdict: "comment",
        comment: "Looks good overall.",
        headSha: "0000000000000000000000000000000000000000"
      }
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error).toBe("STALE_PULL");
    expect(github.calls.some((call) => call.method === "POST" && call.path.startsWith(REPO))).toBe(false);
  });
});