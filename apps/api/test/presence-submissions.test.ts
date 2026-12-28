import { adminAuditEvent } from "@nowly/database/schema/admin";
import { user } from "@nowly/database/schema/auth";
import { creatorPresence, presenceSubmission, presenceSubmissionEvent, presenceSubmissionRevision } from "@nowly/database/schema/creator";
import { staffNotification } from "@nowly/database/schema/notification";
import { presence, presenceAnnouncement } from "@nowly/database/schema/presence";
import { creatorDefinition, presenceFolder, presenceSlug } from "@nowly/presence-creator";
import { sampleCreatorDraft } from "@nowly/presence-creator/creator-fixtures";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { creatorImages } from "./creator-images.fixture";
import { createTestDatabase, seedExtensionToken, seedUser, type TestDatabase } from "./database";
import { inject, mount } from "./http";
import { fakeNoloFolders } from "./nolo-folders.fixture";

const mockSession = vi.hoisted(() => ({ userId: null as string | null }));

vi.mock("@/features/auth/better-auth", () => ({
  getAuth: () => ({
    api: { getSession: vi.fn(async () => (mockSession.userId ? { user: { id: mockSession.userId } } : null)) }
  })
}));

const storage = vi.hoisted(() => ({
  enabled: true,
  commands: [] as Array<{
    name: string;
    input: Record<string, unknown>;
  }>,
  onPut: null as ((key: string) => Promise<void>) | null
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
        if (command.constructor.name === "PutObjectCommand" && storage.onPut) await storage.onPut(String(command.input.Key));
        return {};
      }
    )
  }),
  publicObjectUrl: (key: string) => `https://cdn.test/${key}`
}));

vi.mock("@/features/safety/host-lists", () => ({
  getHostList: async (name: string) => new Set(name === "adult" ? ["adult.example"] : [])
}));

const AUTHOR = "author-1";
const OTHER = "author-2";
const MODERATOR = "moderator-1";
const ADMIN = "admin-1";
const WEBHOOK_SECRET = "creator-webhook-test";

let database: TestDatabase;
let creator: Record<string, string>;
let images: Awaited<ReturnType<typeof creatorImages>>;

const SAMPLE = {
  ...creatorDefinition(sampleCreatorDraft()),
  id: "abcd1234"
};

const definition = (overrides: Record<string, unknown> = {}) => ({ ...structuredClone(SAMPLE), ...overrides });

const slug = presenceSlug(SAMPLE.name);

const app = async () => {
  const [{ presenceSubmissionRoutes }, { accountRoutes }] = await Promise.all([
    import("@/features/presence-submissions/presence-submissions.routes"),
    import("@/features/account/account.routes")
  ]);
  return mount("/", presenceSubmissionRoutes).route("/", accountRoutes);
};

const submit = async (
  headers = creator,
  body: Record<string, unknown> = {
    definition: definition(),
    translate: true
  }
) =>
  inject(await app(), {
    method: "POST",
    url: "/me/presence-submissions",
    headers,
    payload: {
      assets: {
        ...images,
        thumbnailRightsConfirmed: true
      },
      ...body
    }
  });

const asSession = async (userId: string, request: Parameters<typeof inject>[1]) => {
  mockSession.userId = userId;
  const response = await inject(await app(), request);
  mockSession.userId = null;
  return response;
};

const review = (userId: string, id: string, payload: Record<string, unknown>) =>
  asSession(userId, {
    method: "POST",
    url: `/presence-submissions/${id}/reviews`,
    payload
  });

const publish = (userId: string, id: string, revision: number) =>
  asSession(userId, {
    method: "POST",
    url: `/presence-submissions/${id}/publish`,
    payload: { revision }
  });

const detail = (userId: string, id: string) => asSession(userId, { url: `/presence-submissions/${id}` });

beforeAll(async () => {
  [database, images] = await Promise.all([
    createTestDatabase(),
    creatorImages()
  ]);
});
beforeEach(async () => {
  vi.stubEnv("CREATOR_WEBHOOK_SECRET", WEBHOOK_SECRET);
  await database.reset();
  storage.enabled = true;
  storage.commands = [];
  storage.onPut = null;

  for (const id of [AUTHOR, OTHER, MODERATOR, ADMIN]) await seedUser(database.db, id);

  await database.db.update(user).set({ discordId: "1234" }).where(eq(user.id, AUTHOR));
  await database.db.update(user).set({ discordId: "5678" }).where(eq(user.id, OTHER));
  await database.db.update(user).set({ role: "moderator" }).where(eq(user.id, MODERATOR));
  await database.db.update(user).set({ role: "admin" }).where(eq(user.id, ADMIN));
  creator = {
    authorization: `Bearer ${await seedExtensionToken({
      userId: AUTHOR,
      scopes: ["creator"]
    })}`
  };
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
afterAll(() => database.close());

describe("submitting a presence", () => {
  it("keeps the author's test report on the revision and drops a malformed one", async () => {
    const report = {
      runs: 2,
      pages: [
        {
          name: "Home",
          status: "passed"
        },
        {
          name: "Video",
          status: "manual"
        }
      ]
    };
    const { id } = (
      await submit(creator, {
        definition: definition(),
        test: report
      })
    ).json();
    expect((await detail(AUTHOR, id)).json().revisions[0].test).toEqual(report);

    await review(MODERATOR, id, {
      revision: 1,
      verdict: "request_changes",
      message: "Again"
    });
    const resent = await submit(creator, {
      definition: definition(),
      test: { runs: "many" }
    });
    expect(resent.statusCode).toBe(201);
    expect((await detail(AUTHOR, id)).json().revisions[1].test).toBeNull();
  });

  it("keeps the AI tool calls on the revision, for reviewers only, and drops a malformed log", async () => {
    const calls = [
      {
        tool: "set_name",
        target: "Demo",
        status: "ok",
        ms: 12,
        at: 1700000000000,
        summary: "Named"
      },
      {
        tool: "add_page",
        target: "Demo",
        status: "error",
        ms: 30,
        at: 1700000005000,
        summary: "Failed"
      }
    ];
    const { id } = (
      await submit(creator, {
        definition: definition(),
        aiCalls: calls
      })
    ).json();

    const history = await asSession(MODERATOR, { url: `/presence-submissions/${id}/ai-history` });
    expect(history.statusCode).toBe(200);
    expect(history.json()).toMatchObject({
      slug,
      blocks: [
        {
          submissionId: id,
          revision: 1,
          author: { id: AUTHOR },
          from: new Date(1700000000000).toISOString(),
          to: new Date(1700000005000).toISOString(),
          calls
        }
      ]
    });
    expect(JSON.stringify((await detail(AUTHOR, id)).json())).not.toContain("add_page");
    expect((await asSession(AUTHOR, { url: `/presence-submissions/${id}/ai-history` })).statusCode).toBe(403);
    expect((await asSession(MODERATOR, { url: "/presence-submissions/aaaaaaaaaaaaaaaaaaaaaaaa/ai-history" })).statusCode).toBe(404);

    await review(MODERATOR, id, {
      revision: 1,
      verdict: "request_changes",
      message: "Again"
    });
    const resent = await submit(creator, {
      definition: definition(),
      aiCalls: [{ tool: 42 }]
    });
    expect(resent.statusCode).toBe(201);
    expect((await asSession(MODERATOR, { url: `/presence-submissions/${id}/ai-history` })).json().blocks).toHaveLength(1);
  });

  it("merges the AI history of every author of a presence in time order", async () => {
    const entry = (id: string, authorId: string, at: number) => ({
      id,
      authorId,
      at,
      call: {
        tool: "set_name",
        target: "",
        status: "ok",
        ms: 1,
        at,
        summary: id
      }
    });
    const later = entry("b".repeat(24), OTHER, 1800000000000);
    const first = entry("a".repeat(24), AUTHOR, 1700000000000);

    for (const item of [later, first]) {
      await database.db.insert(presenceSubmission).values({
        id: item.id,
        draftId: `draft-${item.authorId}`,
        authorId: item.authorId,
        kind: "create",
        slug,
        status: "published",
        revision: 1
      });
      await database.db.insert(presenceSubmissionRevision).values({
        id: `rev-${item.id}`,
        submissionId: item.id,
        number: 1,
        authorId: item.authorId,
        definition: SAMPLE,
        aiCalls: [item.call]
      });
    }

    const history = (await asSession(MODERATOR, { url: `/presence-submissions/${later.id}/ai-history` })).json();
    expect(
      history.blocks.map(
        (block: {
          author: {
            id: string;
          };
        }) => block.author.id
      )
    ).toEqual([AUTHOR, OTHER]);
  });

  it("needs a creator token and a linked Discord account", async () => {
    expect((await submit({})).statusCode).toBe(401);
    expect(
      (
        await submit({
          authorization: `Bearer ${await seedExtensionToken({
            userId: AUTHOR,
            scopes: ["sync"]
          })}`
        })
      ).statusCode
    ).toBe(401);

    const noDiscord = await submit({
      authorization: `Bearer ${await seedExtensionToken({
        userId: ADMIN,
        scopes: ["creator"]
      })}`
    });
    expect(noDiscord.statusCode).toBe(403);
    expect(noDiscord.json().error).toBe("CREATOR_REQUIRED");
  });

  it("stores revision 1 with the account as author and server-generated files", async () => {
    const res = await submit(creator, {
      definition: definition({
        author: { name: "Forged" },
        script: "fetch('x')"
      }),
      translate: true,
      files: [
        {
          path: "x.ts",
          content: "evil"
        }
      ]
    });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({
      status: "submitted",
      revision: 1
    });

    const [revision] = await database.db.select().from(presenceSubmissionRevision);
    expect(revision.definition).toMatchObject({
      author: {
        name: AUTHOR,
        discord: "1234"
      }
    });
    expect(revision.definition).not.toHaveProperty("script");
    expect(JSON.stringify(revision.files)).not.toContain("evil");
    expect(revision.changes).toEqual([
      {
        field: "definition",
        kind: "added"
      }
    ]);
  });

  it("refuses adult sites and official Discord applications", async () => {
    const adult = await submit(creator, {
      definition: definition({
        domains: ["www.adult.example"]
      })
    });
    expect(adult.json().error).toBe("ADULT_SITE");

    await database.db.insert(presence).values({
      slug: "official",
      metadata: { discordAppId: "111111111111111111" }
    });
    const reserved = await submit(creator, { definition: definition({ discordAppId: "111111111111111111" }) });
    expect(reserved.json().error).toBe("DISCORD_APP_RESERVED");
  });

  it("notifies staff when a presence enters the submitted column, including resubmissions", async () => {
    const { id } = (await submit()).json();

    const first = await database.db.select().from(staffNotification);
    expect(first.map((row) => row.userId).sort()).toEqual([ADMIN, MODERATOR].sort());
    expect(first[0]).toMatchObject({
      kind: "submission_submitted",
      targetId: id,
      subject: SAMPLE.name,
      actorName: AUTHOR,
      readAt: null
    });
    expect(first[0].details).toMatchObject({
      submissionKind: "create",
      revision: 1
    });

    await review(MODERATOR, id, {
      revision: 1,
      verdict: "request_changes",
      message: "Again"
    });
    await submit(creator, {
      definition: definition({ color: "#123456" }),
      translate: true
    });

    const notifications = await database.db.select().from(staffNotification).where(eq(staffNotification.targetId, id));
    expect(notifications).toHaveLength(4);
    expect(
      notifications.filter(
        (row) =>
          row.kind === "submission_submitted" &&
          (
            row.details as {
              revision?: number;
            }
          ).revision === 2
      )
    ).toHaveLength(2);
    expect(
      notifications.find(
        (row) =>
          (
            row.details as {
              revision?: number;
            }
          ).revision === 2
      )
    ).toMatchObject({
      subject: SAMPLE.name,
      actorName: AUTHOR
    });
  });

  it("answers 422 with a readable message for an invalid definition", async () => {
    const res = await submit(creator, {
      definition: definition({
        pages: []
      })
    });
    expect(res.statusCode).toBe(422);
    expect(typeof res.json().message).toBe("string");
  });

  it("refuses a second submission for the same presence and edits of a catalog presence", async () => {
    await submit();
    const other = await submit(
      {
        authorization: `Bearer ${await seedExtensionToken({
          userId: OTHER,
          scopes: ["creator"]
        })}`
      },
      { definition: definition({ id: "zz99yy88" }) }
    );
    expect(other.statusCode).toBe(409);
    expect(other.json().error).toBe("SUBMISSION_PENDING");

    await database.reset();
    await seedUser(database.db, AUTHOR);
    await database.db.update(user).set({ discordId: "1234" }).where(eq(user.id, AUTHOR));
    await database.db.insert(presence).values({ slug });
    const legacy = await submit({
      authorization: `Bearer ${await seedExtensionToken({
        userId: AUTHOR,
        scopes: ["creator"]
      })}`
    });
    expect(legacy.json().error).toBe("NOT_CREATOR_PRESENCE");
  });

  it("locks a submission under review and accepts a new revision after changes are requested", async () => {
    const { id } = (await submit()).json();
    expect((await submit()).json().error).toBe("SUBMISSION_LOCKED");

    await review(MODERATOR, id, {
      revision: 1,
      verdict: "request_changes",
      message: "Fix the video page",
      comments: [
        {
          field: "page.details",
          page: "Video",
          message: "First line is empty"
        }
      ]
    });
    const statuses = (
      await inject(await app(), {
        url: `/me/presence-submissions?ids=${id}`,
        headers: creator
      })
    ).json();
    expect(statuses).toEqual([
      expect.objectContaining({
        id,
        status: "changes_requested",
        note: "Fix the video page"
      })
    ]);

    const base = definition();
    const resent = await submit(creator, {
      definition: {
        ...base,
        description: {
          ...base.description,
          "en-US": "A better description"
        }
      }
    });
    expect(resent.json()).toMatchObject({
      id,
      status: "submitted",
      revision: 2
    });
    const body = (await detail(AUTHOR, id)).json();
    expect(body.revisions.map((item: { number: number }) => item.number)).toEqual([1, 2]);
    expect(body.revisions[1].changes).toEqual([
      {
        field: "description",
        kind: "changed"
      }
    ]);
    expect(body.reviews[0]).toMatchObject({
      verdict: "request_changes",
      revision: 1,
      reviewer: { id: MODERATOR },
      comments: [
        {
          field: "page.details",
          page: "Video"
        }
      ]
    });
    expect(body.history.map((event: { type: string }) => event.type)).toEqual(["submitted", "review.request_changes", "resubmitted"]);
  });
});

describe("own submission statuses", () => {
  const statuses = async (ids: string, headers = creator) =>
    (
      await inject(await app(), {
        url: `/me/presence-submissions?ids=${ids}`,
        headers
      })
    ).json();

  it("reports the latest review without changing the status for a comment", async () => {
    const { id } = (await submit()).json();
    expect((await statuses(id))[0].lastReview).toBeUndefined();

    await review(MODERATOR, id, {
      revision: 1,
      verdict: "comment",
      message: "Looks promising"
    });
    const [first] = await statuses(id);
    expect(first).toMatchObject({
      status: "submitted",
      lastReview: { verdict: "comment" }
    });

    await review(MODERATOR, id, {
      revision: 1,
      verdict: "approve"
    });
    const [second] = await statuses(id);
    expect(second.status).toBe("approved");
    expect(second.lastReview.verdict).toBe("approve");
    expect(second.lastReview.id).not.toBe(first.lastReview.id);
  });

  it("never lists another author's submission", async () => {
    const { id } = (await submit()).json();
    await review(MODERATOR, id, {
      revision: 1,
      verdict: "comment",
      message: "Note"
    });
    const other = {
      authorization: `Bearer ${await seedExtensionToken({
        userId: OTHER,
        scopes: ["creator"]
      })}`
    };
    expect(await statuses(id, other)).toEqual([]);
  });
});

describe("submission files", () => {
  it("lists the files the current generator produces, even for older revisions", async () => {
    const id = (await submit(creator, { definition: definition() })).json().id;
    await database.db.update(presenceSubmissionRevision).set({
      files: []
    });

    const paths = (await detail(AUTHOR, id)).json().files.map((file: { path: string }) => file.path);
    expect(paths.some((path: string) => path.endsWith("/metadata.json"))).toBe(true);
    expect(paths.some((path: string) => path.endsWith("/presence.ts"))).toBe(true);
    expect(paths.some((path: string) => path.endsWith("/settings.ts"))).toBe(true);
  });
});

describe("submission images", () => {
  const uploadedKeys = () => storage.commands.filter((command) => command.name === "PutObjectCommand").map((command) => String(command.input.Key));

  const deletedKeys = () =>
    storage.commands
      .filter((command) => command.name === "DeleteObjectsCommand")
      .flatMap((command) =>
        (
          command.input.Delete as {
            Objects: {
              Key: string;
            }[];
          }
        ).Objects.map(({ Key }) => Key)
      );

  const pauseConcurrentUploads = () => {
    let finishUploads: (() => void) | undefined;
    const ready = new Promise<void>((resolve) => {
      finishUploads = resolve;
    });
    storage.onPut = async () => {
      if (uploadedKeys().length === 6) finishUploads?.();
      await ready;
    };
  };

  it("stores the verified images per revision and exposes their URLs", async () => {
    const { id } = (await submit()).json();
    const puts = uploadedKeys();
    expect(puts.map((key) => key.split("/").at(-1)).sort()).toEqual(["icon.png", "logo.png", "thumbnail.jpg"]);
    expect(Object.values((await detail(AUTHOR, id)).json().assets).sort()).toEqual(puts.map((key) => `https://cdn.test/${key}`).sort());
  });

  it("refuses invalid images, missing rights and missing storage before writing anything", async () => {
    const opaque = await submit(creator, {
      definition: definition(),
      assets: {
        ...images,
        icon: images.logo,
        thumbnailRightsConfirmed: true
      }
    });
    expect(opaque.statusCode).toBe(422);
    expect(opaque.json().error).toBe("INVALID_IMAGE");

    const noRights = await submit(creator, {
      definition: definition(),
      assets: {
        ...images,
        thumbnailRightsConfirmed: false
      }
    });
    expect(noRights.statusCode).toBe(422);

    storage.enabled = false;
    const offline = await submit();
    expect(offline.statusCode).toBe(503);
    expect(offline.json().error).toBe("STORAGE_UNAVAILABLE");
    expect(storage.commands).toEqual([]);
    expect(await database.db.select().from(presenceSubmissionRevision)).toEqual([]);
  });

  it("deletes the uploaded images when the submission changed during the upload", async () => {
    const { id } = (await submit()).json();
    await review(MODERATOR, id, {
      revision: 1,
      verdict: "request_changes",
      message: "Retry"
    });
    storage.commands = [];
    storage.onPut = async () => {
      storage.onPut = null;
      await database.db.update(presenceSubmission).set({ revision: 5 }).where(eq(presenceSubmission.id, id));
    };

    const res = await submit();
    expect(res.statusCode).toBe(409);
    expect(res.json().error).toBe("STALE_REVISION");
    expect(deletedKeys().sort()).toEqual(uploadedKeys().sort());
  });

  it("cleans up an interrupted upload without creating a revision", async () => {
    storage.onPut = async (key) => {
      if (key.endsWith("/logo.png")) throw new Error("Storage write failed");
    };

    expect((await submit()).statusCode).toBe(500);
    expect(uploadedKeys()).toHaveLength(3);
    expect(deletedKeys().sort()).toEqual(uploadedKeys().sort());
    expect(await database.db.select().from(presenceSubmissionRevision)).toEqual([]);
  });

  it("keeps the winning revision's images when two resubmissions race", async () => {
    const { id } = (await submit()).json();
    await review(MODERATOR, id, {
      revision: 1,
      verdict: "request_changes",
      message: "Retry"
    });
    storage.commands = [];
    pauseConcurrentUploads();

    const responses = await Promise.all([
      submit(),
      submit()
    ]);
    expect(responses.map(({ statusCode }) => statusCode).sort()).toEqual([201, 409]);
    const remainingKeys = uploadedKeys().filter((key) => !deletedKeys().includes(key));
    expect(remainingKeys).toHaveLength(3);
    const response = await detail(AUTHOR, id);
    expect(response.json().revision).toBe(2);
    expect(Object.values(response.json().assets).sort()).toEqual(remainingKeys.map((key) => `https://cdn.test/${key}`).sort());
  });

  it("allows only one pending submission for a slug when two authors race", async () => {
    const otherToken = await seedExtensionToken({
      userId: OTHER,
      scopes: ["creator"]
    });
    pauseConcurrentUploads();

    const responses = await Promise.all([
      submit(),
      submit({ authorization: `Bearer ${otherToken}` })
    ]);
    expect(responses.map(({ statusCode }) => statusCode).sort()).toEqual([201, 409]);
    expect(responses.find(({ statusCode }) => statusCode === 409)?.json().error).toBe("SUBMISSION_PENDING");
    expect(await database.db.select().from(presenceSubmission)).toHaveLength(1);
  });
});

describe("creator presences", () => {
  it("serves a published definition to reviewers and creators only", async () => {
    await database.db.insert(creatorPresence).values({
      slug,
      definition: definition(),
      revision: 3
    });

    expect((await asSession(MODERATOR, { url: `/creator-presences/${slug}` })).json()).toMatchObject({
      slug,
      revision: 3
    });
    expect((await asSession(AUTHOR, { url: `/creator-presences/${slug}` })).statusCode).toBe(200);
    expect((await asSession(MODERATOR, { url: "/creator-presences/unknown" })).statusCode).toBe(404);
  });
});

describe("dismissing a refused submission", () => {
  const dismiss = async (id: string) =>
    inject(await app(), {
      method: "DELETE",
      url: `/me/presence-submissions/${id}`,
      headers: creator
    });

  it("hides it from its author only once refused, and keeps it for staff", async () => {
    const { id } = (await submit()).json();

    expect((await dismiss(id)).statusCode).toBe(409);

    await review(MODERATOR, id, {
      revision: 1,
      verdict: "reject",
      message: "Not suitable"
    });
    expect((await dismiss("unknown")).statusCode).toBe(404);
    expect((await dismiss(id)).statusCode).toBe(204);
    expect((await asSession(AUTHOR, { url: "/me/creations" })).json().items).toEqual([]);
    expect((await asSession(MODERATOR, { url: "/presence-submissions/queue?status=rejected" })).json().items).toHaveLength(1);
  });
});

describe("account creations", () => {
  it("lists only the signed-in author's creations with their name", async () => {
    const { id } = (await submit()).json();

    const own = await asSession(AUTHOR, { url: "/me/creations" });
    expect(own.statusCode).toBe(200);
    expect(own.json().items).toEqual([
      expect.objectContaining({
        id,
        name: SAMPLE.name,
        slug,
        status: "submitted",
        kind: "create"
      })
    ]);
    expect((await asSession(OTHER, { url: "/me/creations" })).json().items).toEqual([]);
    expect((await inject(await app(), { url: "/me/creations" })).statusCode).toBe(401);
  });

  it("lists only the author's published creations for the extension", async () => {
    const { id } = (await submit()).json();
    const listed = async (headers = creator) =>
      (
        await inject(await app(), {
          url: "/me/published-presences",
          headers
        })
      ).json().items;

    expect(await listed()).toEqual([]);

    await database.db.update(presenceSubmission).set({ status: "published" }).where(eq(presenceSubmission.id, id));

    expect(await listed()).toEqual([
      {
        slug,
        name: SAMPLE.name
      }
    ]);
    expect((await inject(await app(), { url: "/me/published-presences" })).statusCode).toBe(401);
  });

  it("names queue items and the detail view and exposes the submission assets in the queue", async () => {
    const { id } = (await submit()).json();

    const item = (await asSession(MODERATOR, { url: "/presence-submissions/queue" })).json().items[0];
    const view = (await detail(AUTHOR, id)).json();
    expect(item).toMatchObject({ name: SAMPLE.name });
    expect(view).toMatchObject({ name: SAMPLE.name });
    expect(item.assets).toEqual(view.assets);
    expect(item.assets.thumbnail).toMatch(/^https:\/\/cdn\.test\//);
    expect(item.assets.logo).toMatch(/^https:\/\/cdn\.test\//);
    expect(item.assets.icon).toMatch(/^https:\/\/cdn\.test\//);
  });
});

describe("reviewing and publishing", () => {
  it("lets a moderator approve but only an admin publish", async () => {
    const { id } = (await submit()).json();

    expect((await asSession(MODERATOR, { url: "/presence-submissions/queue" })).json().items).toHaveLength(1);
    expect(
      (
        await review(MODERATOR, id, {
          revision: 1,
          verdict: "approve"
        })
      ).json()
    ).toMatchObject({ status: "approved" });
    expect((await publish(MODERATOR, id, 1)).statusCode).toBe(403);

    const published = await publish(ADMIN, id, 1);
    expect(published.json()).toMatchObject({
      status: "in_progress",
      withoutReview: false
    });
    const queue = async (status?: string) => (await asSession(MODERATOR, { url: `/presence-submissions/queue${status ? `?status=${status}` : ""}` })).json();
    expect((await queue()).items).toHaveLength(0);
    expect((await queue("in_progress")).items).toMatchObject([
      {
        id,
        status: "in_progress"
      }
    ]);
    expect((await queue("all")).items).toHaveLength(1);
    expect((await queue("in_progress")).counts).toMatchObject({
      pending: 0,
      in_progress: 1,
      published: 0,
      all: 1
    });
    expect((await asSession(MODERATOR, { url: "/presence-submissions/queue?status=bogus" })).statusCode).toBe(400);
    expect((await database.db.select().from(adminAuditEvent)).map((event) => event.action)).toEqual(["submission.review", "submission.publish"]);
  });

  it("lets an admin review and publish their own submission", async () => {
    await database.db.update(user).set({ discordId: "9999" }).where(eq(user.id, ADMIN));
    const adminCreator = {
      authorization: `Bearer ${await seedExtensionToken({
        userId: ADMIN,
        scopes: ["creator"]
      })}`
    };
    const { id } = (await submit(adminCreator)).json();

    const proposed = await inject(await app(), {
      method: "POST",
      url: `/presence-submissions/${id}/proposals`,
      headers: adminCreator,
      payload: {
        revision: 1,
        message: "Changed the color",
        definition: definition({ color: "#123456" })
      }
    });
    expect(proposed.json().status).toBe("changes_requested");

    const resent = await submit(adminCreator, {
      definition: definition({ color: "#123456" }),
      translate: true
    });
    expect(resent.json()).toMatchObject({
      id,
      status: "submitted",
      revision: 2
    });
    expect(
      (
        await review(ADMIN, id, {
          revision: 2,
          verdict: "approve"
        })
      ).json()
    ).toMatchObject({ status: "approved" });
    expect((await publish(ADMIN, id, 2)).json()).toMatchObject({
      status: "in_progress",
      withoutReview: false
    });
  });

  it("refuses a moderator reviewing their own submission", async () => {
    await database.db.update(user).set({ discordId: "7777" }).where(eq(user.id, MODERATOR));
    const moderatorCreator = {
      authorization: `Bearer ${await seedExtensionToken({
        userId: MODERATOR,
        scopes: ["creator"]
      })}`
    };
    const { id } = (await submit(moderatorCreator)).json();

    const res = await review(MODERATOR, id, {
      revision: 1,
      verdict: "approve"
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().error).toBe("OWN_SUBMISSION");
  });

  it("marks a direct admin publication as published without review", async () => {
    const { id } = (await submit()).json();
    expect((await publish(ADMIN, id, 1)).json().withoutReview).toBe(true);

    const history = (await detail(ADMIN, id)).json().history;
    expect(history.at(-1)).toMatchObject({
      type: "publish",
      actor: { id: ADMIN },
      details: { withoutReview: true }
    });
  });

  it("shows the scheduled announcement on the review detail and lets an admin publish it now", async () => {
    const { id } = (await submit()).json();
    await database.db.update(presenceSubmission).set({ status: "in_progress" }).where(eq(presenceSubmission.id, id));
    const scheduledFor = new Date(Date.now() + 60 * 60 * 1000);
    await database.db.insert(presence).values({ slug });
    await database.db.insert(presenceAnnouncement).values({
      id: "announcement-1",
      slug,
      version: "1.0.0",
      kind: "published",
      payload: {
        slug,
        name: SAMPLE.name,
        version: "1.0.0",
        kind: "published",
        changelog: "First release."
      },
      scheduledFor
    });

    expect((await detail(MODERATOR, id)).json().announcement).toMatchObject({
      id: "announcement-1",
      scheduledFor: scheduledFor.toISOString(),
      status: "scheduled",
      sentAt: null
    });

    const url = `/presence-submissions/${id}/announcement/publish-now`;
    expect(
      (
        await asSession(MODERATOR, {
          method: "POST",
          url
        })
      ).statusCode
    ).toBe(403);
    vi.stubEnv("DISCORD_WEBHOOK_PRESENCE_URL", "https://discord.com/api/webhooks/test/token");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        if (String(input).includes("cdn.nowly.me")) return new Response(null, { status: 404 });

        return new Response(null, { status: 204 });
      })
    );

    const published = await asSession(ADMIN, {
      method: "POST",
      url
    });
    expect(published.statusCode).toBe(200);
    expect(published.json()).toMatchObject({
      id: "announcement-1",
      status: "sent"
    });
    expect((await detail(ADMIN, id)).json().announcement).toMatchObject({
      id: "announcement-1",
      status: "sent"
    });

    const again = await asSession(ADMIN, {
      method: "POST",
      url
    });
    expect(again.statusCode).toBe(409);
    expect(again.json().error).toBe("ANNOUNCEMENT_NOT_SCHEDULED");
  });

  it("renders the announcement card for an admin without publishing it", async () => {
    const { id } = (await submit()).json();
    await database.db.update(presenceSubmission).set({ status: "in_progress" }).where(eq(presenceSubmission.id, id));
    const url = `/presence-submissions/${id}/announcement/image`;

    const missing = await asSession(ADMIN, { url });
    expect(missing.statusCode).toBe(409);
    expect(missing.json().error).toBe("ANNOUNCEMENT_NOT_SCHEDULED");

    await database.db.insert(presence).values({ slug });
    await database.db.insert(presenceAnnouncement).values({
      id: "announcement-1",
      slug,
      version: "1.0.0",
      kind: "published",
      payload: {
        slug,
        name: SAMPLE.name,
        version: "1.0.0",
        kind: "published",
        changelog: "First release."
      },
      scheduledFor: new Date(Date.now() + 60 * 60 * 1000)
    });
    expect((await asSession(MODERATOR, { url })).statusCode).toBe(403);

    const logo = new Uint8Array(Buffer.from(images.logo.split(",")[1], "base64"));
    const fetchMock = vi.fn(async (input: string | URL | Request) =>
      String(input).includes("cdn.nowly.me") ? new Response(logo, { status: 200 }) : new Response(null, { status: 204 })
    );
    vi.stubGlobal("fetch", fetchMock);

    const image = await asSession(ADMIN, { url });
    expect(image.statusCode).toBe(200);
    expect(image.headers["content-type"]).toBe("image/png");
    expect(image.headers["cache-control"]).toBe("no-store");
    expect(image.rawPayload.subarray(0, 8)).toEqual(Buffer.from("89504e470d0a1a0a", "hex"));

    // Only the CDN was read: nothing reached Discord and the announcement is still scheduled.
    expect(fetchMock.mock.calls.map(([input]) => String(input))).toEqual([`https://cdn.nowly.me/presences/${slug}/assets/logo.png`]);
    expect((await detail(ADMIN, id)).json().announcement).toMatchObject({
      id: "announcement-1",
      status: "scheduled",
      sentAt: null
    });

    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    const unavailable = await asSession(ADMIN, { url });
    expect(unavailable.statusCode).toBe(404);
    expect(unavailable.json().error).toBe("ANNOUNCEMENT_IMAGE_UNAVAILABLE");
  });

  it("refuses stale revisions, own reviews, invalid transitions and empty change requests", async () => {
    const { id } = (await submit()).json();
    expect(
      (
        await review(MODERATOR, id, {
          revision: 2,
          verdict: "approve"
        })
      ).json().error
    ).toBe("STALE_REVISION");
    expect(
      (
        await review(MODERATOR, id, {
          revision: 1,
          verdict: "request_changes"
        })
      ).statusCode
    ).toBe(400);
    expect(
      (
        await review(AUTHOR, id, {
          revision: 1,
          verdict: "approve"
        })
      ).statusCode
    ).toBe(403);

    await review(MODERATOR, id, {
      revision: 1,
      verdict: "reject",
      message: "Duplicate of an existing presence"
    });
    expect(
      (
        await review(MODERATOR, id, {
          revision: 1,
          verdict: "approve"
        })
      ).json().error
    ).toBe("INVALID_TRANSITION");
    expect((await publish(ADMIN, id, 1)).json().error).toBe("INVALID_TRANSITION");
  });

  it("lets a reviewer send an edited definition that the author can read back", async () => {
    const { id } = (await submit()).json();
    const propose = async (userId: string, payload: Record<string, unknown>) =>
      inject(await app(), {
        method: "POST",
        url: `/presence-submissions/${id}/proposals`,
        headers: {
          authorization: `Bearer ${await seedExtensionToken({
            userId,
            scopes: ["creator"]
          })}`
        },
        payload
      });
    const body = {
      revision: 1,
      message: "Fixed the home page",
      definition: definition({ color: "#123456" })
    };
    expect((await propose(OTHER, body)).statusCode).toBe(403);
    expect(
      (
        await propose(MODERATOR, {
          ...body,
          definition: { nope: true }
        })
      ).statusCode
    ).toBe(400);
    expect((await propose(MODERATOR, body)).json().status).toBe("changes_requested");

    const [stored] = (await detail(AUTHOR, id)).json().reviews;
    expect(stored.verdict).toBe("request_changes");
    expect(stored.definition.color).toBe("#123456");
  });

  it("shows a submission only to its author and reviewers", async () => {
    const { id } = (await submit()).json();
    expect((await detail(AUTHOR, id)).statusCode).toBe(200);
    expect((await detail(MODERATOR, id)).statusCode).toBe(200);
    expect((await detail(OTHER, id)).statusCode).toBe(404);
    expect((await inject(await app(), { url: `/presence-submissions/${id}` })).statusCode).toBe(401);
  });
});

describe("publication webhook and creator presences", () => {
  const webhook = async (payload: Record<string, unknown>, secret = WEBHOOK_SECRET) =>
    inject(await app(), {
      method: "POST",
      url: "/presence-submissions/published",
      headers: { authorization: `Bearer ${secret}` },
      payload
    });

  it("sends a submission back to its author when the pull request is closed without merging", async () => {
    const { id } = (await submit()).json();
    await review(MODERATOR, id, {
      revision: 1,
      verdict: "approve"
    });
    await publish(ADMIN, id, 1);
    await database.db.update(presenceSubmission).set({ prNumber: 44 }).where(eq(presenceSubmission.id, id));
    const closed = async (pr: number, secret = WEBHOOK_SECRET) =>
      inject(await app(), {
        method: "POST",
        url: "/presence-submissions/pull-request-closed",
        headers: { authorization: `Bearer ${secret}` },
        payload: { slug, pr }
      });

    expect((await closed(44, "wrong")).statusCode).toBe(401);
    expect((await closed(45)).json().error).toBe("NOT_PUBLISHING");
    expect((await closed(44)).json()).toMatchObject({
      id,
      status: "changes_requested"
    });
    const [row] = await database.db.select().from(presenceSubmission).where(eq(presenceSubmission.id, id));
    expect(row.note).toContain("closed without being merged");
    expect((await database.db.select().from(presenceSubmissionEvent).where(eq(presenceSubmissionEvent.submissionId, id))).map((event) => event.type)).toContain(
      "pr.closed"
    );
    expect((await closed(44)).json().error).toBe("NOT_PUBLISHING");
  });

  it("publishes, stores the creator definition and turns the next submission into an update", async () => {
    const { id } = (await submit()).json();
    await review(MODERATOR, id, {
      revision: 1,
      verdict: "approve"
    });
    await publish(ADMIN, id, 1);

    expect(
      (
        await webhook(
          {
            slug,
            commit: "abc1234",
            pr: 42
          },
          "wrong"
        )
      ).statusCode
    ).toBe(401);
    expect(
      (
        await webhook({
          slug,
          commit: "abc1234",
          pr: 42
        })
      ).json()
    ).toMatchObject({
      id,
      status: "published"
    });
    const [stored] = await database.db.select().from(creatorPresence);
    expect(stored).toMatchObject({
      slug,
      revision: 1,
      submissionId: id,
      updatedById: AUTHOR
    });
    expect(
      (
        await webhook({
          slug,
          commit: "abc1234",
          pr: 42
        })
      ).json().error
    ).toBe("NOT_PUBLISHING");

    const repository = fakeNoloFolders();
    repository.install();

    for (const ref of ["abc1234", "stable"]) repository.set(ref, presenceFolder(SAMPLE.name), "tree-a");

    const base = definition({ id: "upd8te01" });
    const update = await submit(
      {
        authorization: `Bearer ${await seedExtensionToken({
          userId: OTHER,
          scopes: ["creator"]
        })}`
      },
      {
        definition: {
          ...base,
          color: "#112233"
        },
        baseRevision: 1
      }
    );
    expect(update.statusCode).toBe(201);
    const body = (await detail(MODERATOR, update.json().id)).json();
    expect(body).toMatchObject({
      kind: "update",
      baseRevision: 1
    });
    expect(body.revisions[0].changes).toEqual([
      {
        field: "color",
        kind: "changed"
      }
    ]);
  });

  it("exports the author's submissions and erases them with the account", async () => {
    const { id } = (await submit()).json();
    const assets = Object.values((await detail(AUTHOR, id)).json().assets) as string[];
    mockSession.userId = AUTHOR;
    const server = await app();
    expect((await inject(server, { url: "/me/export" })).json().presenceSubmissions).toHaveLength(1);
    await inject(server, {
      method: "DELETE",
      url: "/me"
    });
    expect(await database.db.select().from(presenceSubmissionRevision)).toEqual([]);
    const removal = storage.commands.find((command) => command.name === "DeleteObjectsCommand");
    expect(removal?.input).toMatchObject({
      Delete: { Objects: expect.arrayContaining(assets.map((url) => ({ Key: new URL(url).pathname.slice(1) }))) }
    });
  });
});