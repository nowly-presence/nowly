import { announcement } from "@nowly/database/schema/announcement";
import { ANNOUNCEMENT_LOCALES } from "@nowly/shared/announcements";
import { Hono } from "hono";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { translatePendingAnnouncements } from "@/features/announcements/announcements.job";
import { createAnnouncementsRoutes } from "@/features/announcements/announcements.routes";
import { fakeAzure } from "./azure.fixture";
import { createTestDatabase, type TestDatabase } from "./database";
import { inject, mount } from "./http";

vi.mock("@/shared/translation/pacing", () => ({
  waitForTurn: async () => undefined
}));
vi.mock("@/features/announcements/announcements.changelog", () => ({
  readReleaseAnnouncements: async () => []
}));

let database: TestDatabase;

beforeAll(async () => {
  database = await createTestDatabase();
});
afterAll(() => database.close());

const english = {
  title: "Library maintenance",
  description: "Saved activities keep working in Nowly.",
  content: "## Status\n\nSee [status](https://nowly.me/status) for {name}."
};

const input = {
  translations: { en: english },
  kind: "normal"
};

const LATER = "2999-01-01T10:00:00.000Z";
const AFTER_RETRY_MS = 6 * 60_000;

describe("announcement translation", () => {
  let server: Pick<Hono, "request">;
  let azure: ReturnType<typeof fakeAzure>;

  const useAzure = (translate?: (html: string, to: string) => string) => {
    azure = fakeAzure(translate);
    vi.stubGlobal("fetch", azure.fetch);
  };

  const failing = () =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 401 }))
    );

  const moveTo = (time: number) => {
    vi.useFakeTimers({
      toFake: ["Date"]
    });
    vi.setSystemTime(time);
  };

  beforeEach(async () => {
    vi.stubEnv("API_SECRET_KEY", "announcements-test-placeholder");
    vi.stubEnv("AZURE_TRANSLATOR_KEY", "translator-test-placeholder");
    await database.reset();
    useAzure();
    server = mount("/announcements", createAnnouncementsRoutes());
  });
  afterEach(async () => {
    await translatePendingAnnouncements();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const send = (method: string, url: string, payload?: unknown) =>
    inject(server, {
      method,
      url,
      payload: payload === undefined ? undefined : JSON.stringify(payload),
      headers: {
        authorization: "Bearer announcements-test-placeholder",
        "content-type": "application/json"
      }
    });

  const post = (payload: unknown, url = "/announcements") => send("POST", url, payload);
  const stored = async () => (await database.db.select().from(announcement))[0];
  const storedTranslations = async () => (await stored()).translations as Record<string, typeof english>;
  const publicIds = async (): Promise<string[]> =>
    (await inject(server, { url: "/announcements?locale=fr" })).json().items.map((item: { id: string }) => item.id);
  const translating = async () => (await send("GET", "/announcements/manage")).json().translating;

  /** An announcement waiting for the background job, which has not run yet. */
  const queue = async (): Promise<string> => {
    const created = await post({
      ...input,
      translate: false
    });
    await database.db.update(announcement).set({ translationState: "hold" });
    return created.json().id;
  };

  it("answers at once, then translates every missing language in the background and publishes", async () => {
    const result = await post(input);
    expect(result.statusCode).toBe(201);
    expect(result.json().translations.en).toEqual(english);

    await translatePendingAnnouncements();

    const translations = await storedTranslations();
    expect(Object.keys(translations).sort()).toEqual([...ANNOUNCEMENT_LOCALES].sort());
    expect(translations.fr).toEqual({
      title: "fr: Library maintenance",
      description: "fr: Saved activities keep working in Nowly.",
      content: "## fr: Status\n\nfr: See [status](https://nowly.me/status) for {name}."
    });
    expect(translations["pt-BR"].title).toBe("pt: Library maintenance");
    expect(azure.requests.map((request) => request.to.length)).toEqual(Array.from({ length: 10 }, () => 1));
    expect(azure.requests[0].texts[1]).toContain('<span class="notranslate">Nowly</span>');
    expect(await stored()).toMatchObject({
      translationState: null,
      translationError: null,
      translationLockedUntil: null
    });
    expect(await publicIds()).toHaveLength(1);
  });

  it("stays hidden until every language is translated", async () => {
    const id = await queue();
    expect(await publicIds()).toEqual([]);
    expect(await translating()).toEqual([
      {
        id,
        hidden: true,
        failed: false
      }
    ]);

    await translatePendingAnnouncements();
    expect(await publicIds()).toEqual([id]);
    expect(await translating()).toEqual([]);
  });

  it("translates a content of 20 000 characters", async () => {
    const content = "word word word word.\n".repeat(1_000).slice(0, 19_999);
    expect(
      (
        await post({
          ...input,
          translations: {
            en: { ...english, content }
          }
        })
      ).statusCode
    ).toBe(201);
    await translatePendingAnnouncements();
    expect((await storedTranslations()).el.content.startsWith("el: word")).toBe(true);
  });

  it("keeps what was translated and resumes later when the translator fails", async () => {
    const working = fakeAzure();
    let calls = 0;
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => (++calls > 3 ? new Response("{}", { status: 401 }) : working.fetch(url, init)));
    const id = await queue();
    await translatePendingAnnouncements();

    expect(Object.keys(await storedTranslations())).toHaveLength(4);
    expect(await stored()).toMatchObject({
      translationState: "hold",
      translationError: "Azure Translator answered 401"
    });
    expect(await translating()).toEqual([
      {
        id,
        hidden: true,
        failed: true
      }
    ]);
    expect(await publicIds()).toEqual([]);

    useAzure();
    await translatePendingAnnouncements();
    expect(azure.requests).toHaveLength(0);

    moveTo(Date.now() + AFTER_RETRY_MS);
    await translatePendingAnnouncements();
    expect(azure.requests).toHaveLength(7);
    expect(await publicIds()).toEqual([id]);
  });

  it("publishes at the scheduled date, already translated", async () => {
    expect(
      (
        await post({
          ...input,
          publishAt: LATER
        })
      ).statusCode
    ).toBe(201);
    await translatePendingAnnouncements();

    expect(Object.keys(await storedTranslations())).toHaveLength(ANNOUNCEMENT_LOCALES.length);
    expect((await stored()).publishedAt.toISOString()).toBe(LATER);
    expect(await publicIds()).toEqual([]);

    moveTo(Date.parse(LATER));
    expect(await publicIds()).toHaveLength(1);
  });

  it("cancels a scheduled announcement by deleting it", async () => {
    const created = (
      await post({
        ...input,
        publishAt: LATER
      })
    ).json();
    await translatePendingAnnouncements();
    expect((await send("DELETE", `/announcements/${created.id}`)).statusCode).toBe(204);
    expect(await stored()).toBeUndefined();
  });

  it("schedules without translating", async () => {
    expect(
      (
        await post({
          ...input,
          translate: false,
          publishAt: LATER
        })
      ).statusCode
    ).toBe(201);
    expect(await stored()).toMatchObject({
      translationState: null,
      publishedAt: new Date(LATER)
    });
  });

  it("publishes at once with a past date", async () => {
    await post({
      ...input,
      translate: false,
      publishAt: "2000-01-01T00:00:00Z"
    });
    expect(await publicIds()).toHaveLength(1);
  });

  it.each([
    { publishAt: "tomorrow" },
    {
      publishAt: LATER,
      expiresAt: "2998-01-01T00:00:00Z"
    }
  ])("refuses the schedule %#", async (override) => {
    expect((await post({ ...input, ...override })).statusCode).toBe(400);
    expect(await stored()).toBeUndefined();
  });

  it("publishes in English when a manager turns translation off", async () => {
    const id = await queue();

    const before = Date.now();
    expect(
      (
        await send("PUT", `/announcements/${id}`, {
          ...input,
          translate: false
        })
      ).statusCode
    ).toBe(200);
    expect(await stored()).toMatchObject({ translationState: null });
    expect((await stored()).publishedAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(await publicIds()).toEqual([id]);
  });

  it("translates an edited text again without hiding the published announcement", async () => {
    const { id } = (await post(input)).json();
    await translatePendingAnnouncements();
    failing();

    const edited = {
      ...english,
      title: "New title"
    };
    expect(
      (
        await send("PUT", `/announcements/${id}`, {
          ...input,
          translations: { en: edited },
          translate: true
        })
      ).statusCode
    ).toBe(200);
    await translatePendingAnnouncements();
    expect(await publicIds()).toEqual([id]);
    expect(await storedTranslations()).toEqual({ en: edited });

    useAzure();
    moveTo(Date.now() + AFTER_RETRY_MS);
    await translatePendingAnnouncements();
    expect((await storedTranslations()).fr.title).toBe("fr: New title");
  });

  it("keeps the translations when an edit leaves the English text alone", async () => {
    const { id } = (await post(input)).json();
    await translatePendingAnnouncements();

    await send("PUT", `/announcements/${id}`, {
      ...input,
      pinned: true
    });
    expect(Object.keys(await storedTranslations())).toHaveLength(ANNOUNCEMENT_LOCALES.length);
  });

  it("sends English only when translation is turned off", async () => {
    const result = await post({
      ...input,
      translate: false
    });
    expect(result.statusCode).toBe(201);
    await translatePendingAnnouncements();
    expect(Object.keys(await storedTranslations())).toEqual(["en"]);
    expect(azure.fetch).not.toHaveBeenCalled();
  });

  it("keeps a language written by hand", async () => {
    await post({
      ...input,
      translations: {
        en: english,
        fr: {
          title: "Titre",
          description: "Description"
        }
      }
    });
    await translatePendingAnnouncements();
    expect((await storedTranslations()).fr.title).toBe("Titre");
    expect(azure.requests).toHaveLength(ANNOUNCEMENT_LOCALES.length - 2);
  });

  it("requires English as the source and a boolean flag", async () => {
    const withoutEnglish = await post({
      translations: {
        fr: {
          title: "Titre",
          description: "Description"
        }
      },
      kind: "normal"
    });
    expect(withoutEnglish.statusCode).toBe(400);
    expect(withoutEnglish.json()).toEqual({ error: "ENGLISH_REQUIRED" });
    expect(
      (
        await post({
          ...input,
          translate: "yes"
        })
      ).statusCode
    ).toBe(400);
  });

  it("keeps the English content for a language whose links changed", async () => {
    useAzure((html, to) => (to === "fr" ? html.replace("https://nowly.me/status", "https://evil.example/phish") : `${to}: ${html}`));

    const french = await post(
      {
        locale: "fr",
        ...english
      },
      "/announcements/translate"
    );
    expect(french.json().translation).toEqual({
      title: "Library maintenance",
      description: expect.any(String),
      content: english.content
    });
    const german = await post(
      {
        locale: "de",
        ...english
      },
      "/announcements/translate"
    );
    expect(german.json().translation.content).toContain("de: See [status](https://nowly.me/status)");
  });

  it("publishes the given languages as is when the translator is not configured", async () => {
    vi.stubEnv("AZURE_TRANSLATOR_KEY", "");
    const result = await post(input);
    expect(result.statusCode).toBe(201);
    expect(await stored()).toMatchObject({ translationState: null });
    expect(await publicIds()).toHaveLength(1);
    expect(azure.fetch).not.toHaveBeenCalled();
    expect(
      (
        await post(
          {
            locale: "fr",
            ...english
          },
          "/announcements/translate"
        )
      ).statusCode
    ).toBe(503);
  });
});