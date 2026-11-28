import { announcement } from "@nowly/database/schema/announcement";
import { ANNOUNCEMENT_FEED_LIMIT, ANNOUNCEMENT_LOCALES, AnnouncementSchema, selectAnnouncementTranslation } from "@nowly/shared/announcements";
import { Hono } from "hono";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAnnouncementsRoutes } from "@/features/announcements/announcements.routes";
import { createTestDatabase, type TestDatabase } from "./database";
import { inject, mount } from "./http";

vi.mock("@nowly/env/server", () => ({
  serverEnv: {}
}));
vi.mock("@/features/announcements/announcements.changelog", () => ({
  readReleaseAnnouncements: async () => []
}));

let database: TestDatabase;

beforeAll(async () => {
  database = await createTestDatabase();
});
afterAll(() => database.close());

const storedAnnouncements = () => database.db.select().from(announcement);

const input = {
  translations: {
    fr: {
      title: "Maintenance",
      description: "La bibliothèque est en cours de mise à jour."
    }
  },
  kind: "maintenance",
  pinned: true
};

const row = (overrides: Record<string, unknown> = {}) => ({
  id: "public-post",
  translations: input.translations,
  kind: "maintenance",
  pinned: true,
  severity: null,
  startsAt: null,
  endsAt: null,
  expiresAt: null,
  publishedAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
  ...overrides
});

describe("announcements API", () => {
  let server: Pick<Hono, "request">;
  const seed = (...rows: Array<ReturnType<typeof row>>) => database.db.insert(announcement).values(rows);
  beforeEach(async () => {
    vi.stubEnv("API_SECRET_KEY", "announcements-test-placeholder");
    await database.reset();
    server = mount("/announcements", createAnnouncementsRoutes());
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it.each(["development", "production"])("fails closed without a configured secret in %s", async (environment) => {
    vi.stubEnv("NODE_ENV", environment);
    vi.stubEnv("API_SECRET_KEY", "");

    for (const authorization of [undefined, "Bearer announcements-test-placeholder", "Bearer "]) {
      const result = await inject(server, {
        method: "POST",
        url: "/announcements",
        headers: authorization ? { authorization } : {},
        payload: input
      });
      expect(result.statusCode).toBe(401);
    }

    expect(await storedAnnouncements()).toEqual([]);
  });

  it.each(["development", "production"])("rejects missing and wrong bearer keys in %s", async (environment) => {
    vi.stubEnv("NODE_ENV", environment);

    for (const authorization of [undefined, "Bearer incorrect", "Basic announcements-test-placeholder"]) {
      expect(
        (
          await inject(server, {
            method: "POST",
            url: "/announcements",
            headers: authorization ? { authorization } : {},
            payload: input
          })
        ).statusCode
      ).toBe(401);
    }
  });

  const post = (payload: unknown) =>
    inject(server, {
      method: "POST",
      url: "/announcements",
      payload: JSON.stringify(payload),
      headers: {
        authorization: "Bearer announcements-test-placeholder",
        "content-type": "application/json"
      }
    });

  it("persists a single translation and returns a validated public DTO", async () => {
    const result = await post(input);
    expect(result.statusCode).toBe(201);
    expect(AnnouncementSchema.safeParse(result.json()).success).toBe(true);
    expect(result.json().translations).toEqual({
      fr: {
        ...input.translations.fr,
        content: ""
      }
    });
    const [stored] = await storedAnnouncements();
    expect(stored).toMatchObject({
      kind: "maintenance",
      pinned: true,
      translations: {
        fr: {
          ...input.translations.fr,
          content: ""
        }
      }
    });
    expect(result.body).not.toContain("announcements-test-placeholder");
  });

  it("accepts all supported UI languages without requiring English", async () => {
    const translations = Object.fromEntries(
      ANNOUNCEMENT_LOCALES.map((locale) => [
        locale,
        {
          title: "News",
          description: "Published notice",
          content: "**Safe text**"
        }
      ])
    );
    expect((await post({ ...input, translations })).statusCode).toBe(201);
  });

  it.each([
    {
      translations: {}
    },
    {
      translations: {
        xx: {
          title: "x",
          description: "x"
        }
      }
    },
    {
      translations: {
        "en-US": {
          title: "x",
          description: "x"
        }
      }
    },
    {
      translations: {
        en: {
          title: " ",
          description: "x"
        }
      }
    },
    {
      translations: {
        en: {
          title: "x",
          description: ""
        }
      }
    },
    {
      translations: {
        en: {
          title: "x",
          description: "x",
          content: 1
        }
      }
    },
    {
      translations: {
        en: {
          title: "x".repeat(161),
          description: "x"
        }
      }
    },
    {
      translations: {
        en: {
          title: "x",
          description: "x",
          content: "x".repeat(20_001)
        }
      }
    },
    {
      kind: "warning",
      severity: null
    },
    {
      kind: "warning",
      severity: 4
    },
    {
      kind: "maintenance",
      severity: 1
    },
    { kind: "unknown" },
    { pinned: "true" },
    { startsAt: "invalid" },
    {
      startsAt: "2027-01-02T00:00:00Z",
      endsAt: "2027-01-01T00:00:00Z"
    },
    {
      endsAt: "2027-01-02T00:00:00Z",
      expiresAt: "2027-01-01T00:00:00Z"
    },
    { privateNote: "not public" }
  ])("rejects invalid input %#", async (override) => {
    expect((await post({ ...input, ...override })).statusCode).toBe(400);
    expect(await storedAnnouncements()).toEqual([]);
  });

  it("preserves parsing and size errors even with a generic parent error handler", async () => {
    server = new Hono().onError((_error, c) => c.json({ error: "INTERNAL_SERVER_ERROR" }, 500)).route("/announcements", createAnnouncementsRoutes());
    expect(
      (
        await post({
          ...input,
          content: "x".repeat(1_048_577)
        })
      ).statusCode
    ).toBe(413);
    const invalid = await inject(server, {
      method: "POST",
      url: "/announcements",
      headers: {
        authorization: "Bearer announcements-test-placeholder",
        "content-type": "application/json"
      },
      payload: "{not json"
    });
    expect(invalid.statusCode).toBe(400);
  });

  it("returns only visible posts and queries with bounded explicit public fields", async () => {
    await seed(
      ...[
        row(),
        row({
          id: "future",
          startsAt: new Date("2999-01-01")
        }),
        row({
          id: "unpublished",
          publishedAt: new Date("2999-01-01")
        }),
        row({
          id: "ended",
          endsAt: new Date("2000-01-01")
        }),
        row({
          id: "expired",
          expiresAt: new Date("2000-01-01")
        })
      ]
    );
    const result = await inject(server, { url: "/announcements?locale=fr" });
    expect(result.statusCode).toBe(200);
    expect(
      result
        .json()
        .items.map((item: { id: string }) => item.id)
        .sort()
    ).toEqual(["ended", "public-post"]);
    expect((await inject(server, { url: "/announcements?locale=../secret" })).statusCode).toBe(400);
  });

  it.each([-1, 0, 1])("keeps a notice in fresh public feeds at estimated-end offset %i ms", async (offset) => {
    const end = new Date("2026-10-24T12:00:00Z");
    vi.useFakeTimers({
      toFake: ["Date"]
    });
    vi.setSystemTime(end.getTime() + offset);
    await seed(row({ endsAt: end }));
    const response = await inject(server, { url: "/announcements?locale=fr" });
    expect(response.statusCode).toBe(200);
    expect(response.json().items.map((item: { id: string }) => item.id)).toEqual(["public-post"]);
    expect(response.json().items[0]).toMatchObject({
      pinned: true,
      endsAt: end.toISOString(),
      expiresAt: null
    });
    expect(await storedAnnouncements()).toHaveLength(1);
  });

  it.each([-1, 0, 1])("still honors explicit feed expiry at offset %i ms independently of estimated end", async (offset) => {
    const expiry = new Date("2026-10-24T13:00:00Z");
    vi.useFakeTimers({
      toFake: ["Date"]
    });
    vi.setSystemTime(expiry.getTime() + offset);
    await seed(
      row({
        endsAt: new Date("2026-10-24T12:00:00Z"),
        expiresAt: expiry
      })
    );
    const response = await inject(server, { url: "/announcements?locale=fr" });
    expect(response.statusCode).toBe(200);
    expect(response.json().items.map((item: { id: string }) => item.id)).toEqual(offset < 0 ? ["public-post"] : []);
  });

  it("selects requested locale, English, then deterministic supported-locale order", () => {
    const translations = {
      fr: {
        title: "FR",
        description: "FR",
        content: ""
      },
      de: {
        title: "DE",
        description: "DE",
        content: ""
      }
    };
    expect(selectAnnouncementTranslation({ translations }, "de")?.title).toBe("DE");
    expect(selectAnnouncementTranslation({ translations }, "ja")?.title).toBe("FR");
    expect(
      selectAnnouncementTranslation(
        {
          translations: {
            ...translations,
            en: {
              title: "EN",
              description: "EN",
              content: ""
            }
          }
        },
        "ja"
      )?.title
    ).toBe("EN");
  });

  it("shows the English content under a translation that has none", () => {
    const en = {
      title: "EN",
      description: "EN",
      content: "English content"
    };
    const translations = {
      en,
      fr: {
        title: "FR",
        description: "FR",
        content: ""
      },
      de: {
        title: "DE",
        description: "DE",
        content: "Deutscher Inhalt"
      }
    };

    expect(selectAnnouncementTranslation({ translations }, "fr")).toEqual({
      title: "FR",
      description: "FR",
      content: "English content"
    });
    expect(selectAnnouncementTranslation({ translations }, "de")).toEqual(translations.de);
    expect(
      selectAnnouncementTranslation(
        {
          translations: { fr: translations.fr }
        },
        "fr"
      )
    ).toEqual(translations.fr);
  });

  const long = (letter: string, length: number) => ({
    title: "News",
    description: "Notice",
    content: letter.repeat(length)
  });
  const everyLocale = (content: ReturnType<typeof long>) => Object.fromEntries(ANNOUNCEMENT_LOCALES.map((locale) => [locale, content]));
  const feed = async (query: string) => (await inject(server, { url: `/announcements?${query}` })).json();

  it("accepts a 20 000 character content in every language", async () => {
    expect(
      (
        await post({
          ...input,
          translations: everyLocale(long("あ", 20_000))
        })
      ).statusCode
    ).toBe(201);
  });

  it("keeps the authored English content under 20 000 characters", async () => {
    expect(
      (
        await post({
          ...input,
          translations: { en: long("a", 20_001) }
        })
      ).statusCode
    ).toBe(400);
    expect(
      (
        await post({
          ...input,
          translations: { fr: long("a", 24_000) }
        })
      ).statusCode
    ).toBe(201);
  });

  it("sends only the asked language and English", async () => {
    await seed(row({ translations: everyLocale(long("a", 10)) }));
    expect(Object.keys((await feed("locale=ja")).items[0].translations).sort()).toEqual(["en", "ja"]);
    expect(Object.keys((await feed("locale=ja&full=1")).items[0].translations).sort()).toEqual(["en", "ja"]);
  });

  it("sends long contents whole to the versions that ask for them", async () => {
    await seed(
      row({
        translations: {
          en: long("a", 20_000),
          ja: long("あ", 12_000)
        }
      })
    );
    const result = await feed("locale=ja&full=1");
    expect(result.items[0].translations.ja.content).toHaveLength(12_000);
    expect(result.items[0].translations.en.content).toHaveLength(20_000);
  });

  it.each([
    [
      "both languages when they fit",
      {
        en: long("a", 5_000),
        ja: long("あ", 3_000)
      },
      {
        en: 5_000,
        ja: 3_000
      }
    ],
    [
      "the asked language alone",
      {
        en: long("a", 20_000),
        ja: long("あ", 6_000)
      },
      { ja: 6_000 }
    ],
    [
      "English when the asked language is too heavy",
      {
        en: long("a", 20_000),
        ja: long("あ", 12_000)
      },
      { en: 20_000 }
    ],
    [
      "no content when nothing fits",
      {
        en: long("あ", 12_000),
        ja: long("あ", 12_000)
      },
      { ja: 0 }
    ]
  ])("fits older versions with %s", async (_, translations, expected) => {
    await seed(row({ translations }));
    const [item] = (await feed("locale=ja")).items;
    expect(
      Object.fromEntries(
        Object.entries(
          item.translations as Record<
            string,
            {
              content: string;
            }
          >
        ).map(([locale, texts]) => [locale, texts.content.length])
      )
    ).toEqual(expected);
  });

  it("keeps the feed under the size clients accept", async () => {
    await seed(
      ...Array.from({ length: 80 }, (_, index) =>
        row({
          id: `post-${index}`,
          translations: {
            en: long("a", 20_000),
            ja: long("あ", 12_000)
          }
        })
      )
    );
    const response = await inject(server, { url: "/announcements?locale=ja&full=1" });
    expect(Buffer.byteLength(response.body)).toBeLessThanOrEqual(ANNOUNCEMENT_FEED_LIMIT);
    expect(response.json().items.length).toBeGreaterThan(0);
  });

  it("streams an initial invalidation and an invalidation after publication", async () => {
    const response = await server.request("http://localhost/announcements/events");
    expect(response.headers.get("content-type")).toBe("text/event-stream");
    const reader = response.body?.getReader();
    expect(reader).toBeDefined();
    const first = await reader?.read();
    expect(new TextDecoder().decode(first?.value)).toContain("event: invalidate\ndata: {}");
    await post(input);
    const next = await reader?.read();
    expect(new TextDecoder().decode(next?.value)).toBe("event: invalidate\ndata: {}\n\n");
    await reader?.cancel();
  });

  const send = (method: string, url: string, payload?: unknown, authorization = "Bearer announcements-test-placeholder") =>
    inject(server, {
      method,
      url,
      payload: payload === undefined ? undefined : JSON.stringify(payload),
      headers: {
        authorization,
        "content-type": "application/json"
      }
    });

  it("lists every announcement for managers, including scheduled and expired ones", async () => {
    await seed(
      row({ id: "live" }),
      row({
        id: "later",
        startsAt: new Date("2999-01-01T00:00:00Z")
      }),
      row({
        id: "gone",
        expiresAt: new Date("2020-01-01T00:00:00Z")
      })
    );
    expect((await send("GET", "/announcements/manage", undefined, "Bearer incorrect")).statusCode).toBe(401);
    const result = await send("GET", "/announcements/manage");
    expect(result.statusCode).toBe(200);
    expect(
      result
        .json()
        .items.map((item: { id: string }) => item.id)
        .sort()
    ).toEqual(["gone", "later", "live"]);
  });

  it("edits text, pinned state and maintenance window while keeping the publication date", async () => {
    await seed(
      row({
        id: "edit-me",
        pinned: false
      })
    );
    const result = await send("PUT", "/announcements/edit-me", {
      ...input,
      pinned: false,
      startsAt: "2030-01-01T10:00:00Z",
      endsAt: "2030-01-01T12:00:00Z",
      translations: {
        fr: {
          title: "Nouveau titre",
          description: "Nouvelle description"
        }
      }
    });
    expect(result.statusCode).toBe(200);
    expect(AnnouncementSchema.safeParse(result.json()).success).toBe(true);
    const [stored] = await storedAnnouncements();
    expect(stored.pinned).toBe(false);
    expect(stored.startsAt?.toISOString()).toBe("2030-01-01T10:00:00.000Z");
    expect(stored.endsAt?.toISOString()).toBe("2030-01-01T12:00:00.000Z");
    expect(stored.publishedAt.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(stored.updatedAt.getTime()).toBeGreaterThan(Date.parse("2026-01-01T00:00:00Z"));
  });

  it("rejects invalid edits and unknown announcements", async () => {
    await seed(row({ id: "edit-me" }));
    expect(
      (
        await send("PUT", "/announcements/edit-me", {
          ...input,
          startsAt: "2030-01-02T00:00:00Z",
          endsAt: "2030-01-01T00:00:00Z"
        })
      ).statusCode
    ).toBe(400);
    expect((await send("PUT", "/announcements/missing", input)).statusCode).toBe(404);
    expect((await send("PUT", "/announcements/edit-me", input, "Bearer incorrect")).statusCode).toBe(401);
  });

  it("deletes an announcement", async () => {
    await seed(row({ id: "delete-me" }));
    expect((await send("DELETE", "/announcements/delete-me", undefined, "Bearer incorrect")).statusCode).toBe(401);
    expect((await send("DELETE", "/announcements/delete-me")).statusCode).toBe(204);
    expect(await storedAnnouncements()).toEqual([]);
    expect((await send("DELETE", "/announcements/delete-me")).statusCode).toBe(404);
  });

  it("validates translation requests", async () => {
    expect(
      (
        await send("POST", "/announcements/translate", {
          locale: "en",
          title: "A",
          description: "B"
        })
      ).statusCode
    ).toBe(400);
    expect(
      (
        await send(
          "POST",
          "/announcements/translate",
          {
            locale: "fr",
            title: "A",
            description: "B"
          },
          "Bearer incorrect"
        )
      ).statusCode
    ).toBe(401);
  });
});