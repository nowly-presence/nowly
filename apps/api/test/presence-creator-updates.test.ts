import { user } from "@nowly/database/schema/auth";
import { creatorPresence, presenceSubmission, presenceSubmissionEvent, presenceSubmissionRevision } from "@nowly/database/schema/creator";
import { MIGRATIONS_FOLDER } from "@nowly/database/migrate";
import { creatorDefinition, presenceFolder, presenceSlug } from "@nowly/presence-creator";
import { sampleCreatorDraft } from "@nowly/presence-creator/creator-fixtures";
import { eq, sql } from "drizzle-orm";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { creatorImages } from "./creator-images.fixture";
import { createTestDatabase, seedExtensionToken, seedUser, type TestDatabase } from "./database";
import { inject, mount } from "./http";
import { fakeNoloFolders } from "./nolo-folders.fixture";

vi.mock("@/features/safety/host-lists", () => ({
  getHostList: async () => new Set<string>()
}));

const mockSession = vi.hoisted(() => ({ userId: null as string | null }));

vi.mock("@/features/auth/better-auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn(async () => (mockSession.userId ? { user: { id: mockSession.userId } } : null)) }
  })
}));

vi.mock("@/shared/object-storage", () => ({
  hasObjectStorage: () => true,
  objectStorage: () => ({ send: vi.fn(async () => ({})) }),
  publicObjectUrl: (key: string) => `https://cdn.test/${key}`
}));

const AUTHOR = "author-1";
const OTHER = "author-2";
const MODERATOR = "moderator-1";
const WEBHOOK_SECRET = "creator-webhook-test";
const PUBLISHED_COMMIT = "abc1234";

const SAMPLE = {
  ...creatorDefinition(sampleCreatorDraft()),
  id: "abcd1234",
  author: {
    name: AUTHOR,
    discord: "1234"
  }
};
const slug = presenceSlug(SAMPLE.name);
const folder = presenceFolder(SAMPLE.name);
const repository = fakeNoloFolders();

let database: TestDatabase;
let images: Awaited<ReturnType<typeof creatorImages>>;

const app = async () => mount("/", (await import("@/features/presence-submissions/presence-submissions.routes")).presenceSubmissionRoutes);

const token = async (userId: string, scopes: Array<"creator" | "sync"> = ["creator"]) => ({
  authorization: `Bearer ${await seedExtensionToken({ userId, scopes })}`
});

const read = async (url: string, headers: Record<string, string>) => inject(await app(), { url, headers });

const submit = async (userId: string, overrides: Record<string, unknown> = {}, baseRevision?: number) =>
  inject(await app(), {
    method: "POST",
    url: "/me/presence-submissions",
    headers: await token(userId),
    payload: {
      definition: {
        ...structuredClone(SAMPLE),
        id: "upd8te01",
        ...overrides
      },
      translate: false,
      baseRevision,
      assets: {
        ...images,
        thumbnailRightsConfirmed: true
      }
    }
  });

const asModerator = async (url: string) => {
  mockSession.userId = MODERATOR;
  const response = await inject(await app(), { url });
  mockSession.userId = null;
  return response;
};

const publishPresence = async (publishedCommit: string | null = PUBLISHED_COMMIT) => {
  await database.db.insert(creatorPresence).values({
    slug,
    definition: SAMPLE,
    revision: 2,
    publishedCommit
  });
};

beforeAll(async () => {
  [database, images] = await Promise.all([
    createTestDatabase(),
    creatorImages()
  ]);
});
beforeEach(async () => {
  vi.stubEnv("CREATOR_WEBHOOK_SECRET", WEBHOOK_SECRET);
  repository.install();
  repository.set(PUBLISHED_COMMIT, folder, "tree-a");
  repository.set("stable", folder, "tree-a");
  await database.reset();

  for (const id of [AUTHOR, OTHER, MODERATOR]) await seedUser(database.db, id);

  await database.db.update(user).set({ discordId: "1234" }).where(eq(user.id, AUTHOR));
  await database.db.update(user).set({ discordId: "5678" }).where(eq(user.id, OTHER));
  await database.db.update(user).set({ role: "moderator" }).where(eq(user.id, MODERATOR));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
afterAll(() => database.close());

describe("reading a published creator presence", { timeout: 15_000 }, () => {
  it("is open to creators and reviewers, without calling GitHub", async () => {
    await publishPresence();

    expect((await read(`/creator-presences/${slug}`, await token(OTHER))).json()).toMatchObject({
      slug,
      revision: 2
    });
    expect((await asModerator(`/creator-presences/${slug}`)).statusCode).toBe(200);
    expect(repository.calls).toEqual([]);
    expect((await read(`/creator-presences/${slug}`, await token(OTHER, ["sync"]))).statusCode).toBe(403);
    expect((await read(`/creator-presences/${slug}`, {})).statusCode).toBe(401);
    expect((await read("/creator-presences/unknown", await token(OTHER))).statusCode).toBe(404);
  });

  it("serves a draft base when metadata changes but refuses changed code", async () => {
    await publishPresence();
    const url = `/creator-presences/${slug}/draft`;

    expect((await read(url, await token(OTHER))).json()).toMatchObject({
      slug,
      revision: 2
    });

    repository.set("stable", folder, "tree-b");
    repository.setCode("stable", folder, "presence.ts", "tree-a");
    expect((await read(url, await token(OTHER))).statusCode).toBe(200);

    repository.setCode("stable", folder, "presence.ts", "code-b");
    const changed = await read(url, await token(OTHER));
    expect(changed.statusCode).toBe(409);
    expect(changed.json().error).toBe("CODE_CHANGED");
  });

  it("refuses a draft base when the code cannot be checked", async () => {
    await publishPresence(null);
    const url = `/creator-presences/${slug}/draft`;
    expect((await read(url, await token(OTHER))).json().error).toBe("CODE_CHANGED");

    await database.db.update(creatorPresence).set({ publishedCommit: PUBLISHED_COMMIT });
    repository.fail();
    const unavailable = await read(url, await token(OTHER));
    expect(unavailable.statusCode).toBe(503);
    expect(unavailable.json().error).toBe("REPOSITORY_UNAVAILABLE");

    vi.stubEnv("NOLO_APP_ID", "");
    expect((await read(url, await token(OTHER))).json().error).toBe("REPOSITORY_UNAVAILABLE");
  });
});

describe("proposing an update", { timeout: 15_000 }, () => {
  it("refuses a taken name without a base revision and an outdated base revision", async () => {
    await publishPresence();

    expect((await submit(OTHER)).json().error).toBe("NAME_TAKEN");
    expect((await submit(OTHER, {}, 1)).json().error).toBe("STALE_REVISION");
    expect((await submit(OTHER, { name: "Nowhere" }, 2)).json().error).toBe("STALE_REVISION");
    expect(await database.db.select().from(presenceSubmission)).toEqual([]);
  });

  it("keeps the original author and name, and tells reviewers who proposes it", async () => {
    await publishPresence();

    const res = await submit(
      OTHER,
      {
        name: SAMPLE.name.toUpperCase(),
        color: "#112233"
      },
      2
    );
    expect(res.statusCode).toBe(201);

    const [revision] = await database.db.select().from(presenceSubmissionRevision);
    expect(revision.definition).toMatchObject({
      name: SAMPLE.name,
      author: SAMPLE.author
    });
    expect(revision.changes).toEqual([
      {
        field: "color",
        kind: "changed"
      }
    ]);
    expect((await asModerator(`/presence-submissions/${res.json().id}`)).json()).toMatchObject({
      kind: "update",
      baseRevision: 2,
      author: { id: OTHER },
      originalAuthor: AUTHOR
    });
  });

  it("does not flag the original author's own update", async () => {
    await publishPresence();

    const { id } = (await submit(AUTHOR, { color: "#112233" }, 2)).json();

    expect((await asModerator(`/presence-submissions/${id}`)).json().originalAuthor).toBeNull();
  });

  it("refuses an update once the code changed", async () => {
    await publishPresence();
    repository.setCode("stable", folder, "presence.ts", "code-b");

    expect((await submit(OTHER, {}, 2)).json().error).toBe("CODE_CHANGED");
    expect(await database.db.select().from(presenceSubmission)).toEqual([]);
  });
});

describe("published commit", { timeout: 15_000 }, () => {
  const seedPublishing = async (generated: string | null) => {
    await database.db.insert(presenceSubmission).values({
      id: "a1b2c3d4e5f6a7b8c9d0e1f2",
      draftId: SAMPLE.id,
      authorId: AUTHOR,
      kind: "create",
      slug,
      status: "in_progress",
      revision: 1
    });
    await database.db.insert(presenceSubmissionRevision).values({
      id: "rev-1",
      submissionId: "a1b2c3d4e5f6a7b8c9d0e1f2",
      number: 1,
      authorId: AUTHOR,
      definition: SAMPLE
    });

    if (generated) await database.db.insert(presenceSubmissionEvent).values({
      id: "event-1",
      submissionId: "a1b2c3d4e5f6a7b8c9d0e1f2",
      revision: 1,
      type: "pr.opened",
      status: "in_progress",
      details: { commit: generated }
    });
  };

  const publishedWebhook = async () =>
    inject(await app(), {
      method: "POST",
      url: "/presence-submissions/published",
      headers: { authorization: `Bearer ${WEBHOOK_SECRET}` },
      payload: {
        slug,
        commit: "fedcba9",
        pr: 42
      }
    });

  it.each([
    ["the generated commit", "1234abc", "1234abc"],
    ["the merge commit when none was recorded", null, "fedcba9"]
  ])("stores %s", async (_label, generated, expected) => {
    await seedPublishing(generated);

    expect((await publishedWebhook()).statusCode).toBe(200);

    const [stored] = await database.db.select().from(creatorPresence);
    expect(stored.publishedCommit).toBe(expected);
  });

  it("is filled for presences published before the column existed", async () => {
    await seedPublishing("1234abc");
    await database.db.insert(creatorPresence).values({
      slug,
      definition: SAMPLE,
      submissionId: "a1b2c3d4e5f6a7b8c9d0e1f2"
    });
    const [, backfill] = readFileSync(join(MIGRATIONS_FOLDER, "0013_creator_published_commit.sql"), "utf8").split("--> statement-breakpoint");

    await database.db.execute(sql.raw(backfill));

    const [stored] = await database.db.select().from(creatorPresence);
    expect(stored.publishedCommit).toBe("1234abc");
  });
});

describe("locking and unlocking the creator code", { timeout: 15_000 }, () => {
  it("locks on demand and unlocks on the current base code", async () => {
    await publishPresence();
    const { listCreatorCodeLocks, setCreatorCodeLocked } = await import("@/features/admin/creator-code-lock.service");

    const actor = {
      kind: "user",
      userId: MODERATOR
    } as const;
    const draft = async () => (await read(`/creator-presences/${slug}/draft`, await token(OTHER))).statusCode;

    expect(await listCreatorCodeLocks()).toEqual([
      {
        slug,
        locked: false
      }
    ]);
    expect(await setCreatorCodeLocked(actor, slug, true)).toBe("updated");
    expect(await draft()).toBe(409);
    expect(await listCreatorCodeLocks()).toEqual([
      {
        slug,
        locked: true
      }
    ]);

    repository.setCode("stable", folder, "presence.ts", "code-b");
    expect(await setCreatorCodeLocked(actor, slug, false)).toBe("updated");
    expect(await draft()).toBe(200);
    expect((await database.db.select().from(creatorPresence))[0].publishedCommit).toBe("commit-stable");
    expect(await setCreatorCodeLocked(actor, "unknown", false)).toBe("not-found");
  });
});