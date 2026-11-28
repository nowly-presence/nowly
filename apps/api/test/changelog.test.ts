import { generateChangelog, translateChangelog, type ChangelogContext } from "@/shared/changelog.service";
import { isPlainNote, releaseTitles } from "@/shared/release-note";
import { SUPPORTED_LOCALES } from "@nowly/locales";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeAzure } from "./azure.fixture";

vi.mock("@/shared/translation/pacing", () => ({
  waitForTurn: async () => undefined
}));

const changes = [
  "a1b2c3d fix(youtube-music): reset the timer when the track changes (#46)",
  "b2c3d4e fix(youtube-music): reset the timer when the track changes",
  "c3d4e5f feat(youtubemusic)!: show the album name.",
  "d4e5f60 chore(youtube-music): bump the version",
  "e5f6071 ci(youtube-music): publish faster",
  "f607182 test(youtube-music): cover the player",
  "0718293 docs(youtube-music): describe the player",
  "1829304 fix(youtube): use a thumbnail that always exists",
  "2930415 chore: credit @someone as contributor",
  "3041526 Merge pull request #43 from nowly-presence/feat/x"
].join("\n");

const context: ChangelogContext = {
  slug: "youtube-music",
  type: "modified",
  name: "YouTube Music",
  changedFiles: ["src/Y/YouTube Music/presence.ts"],
  changes,
  prTitle: "fix(youtube-music): reset the timer when the track changes"
};

const written = "The timer now restarts with each new track.";

let azure: ReturnType<typeof fakeAzure>;
let modelRequests: string[];

const stubServices = (model: () => Response = () =>
  Response.json({
    success: true,
    result: {
      response: { note: written }
    }
  })) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      if (!String(input).startsWith("https://api.cloudflare.com/")) return azure.fetch(input, init);

      modelRequests.push(String(init?.body));
      return model();
    })
  );
};

const answering = (note: string) => () =>
  Response.json({
    success: true,
    result: {
      response: { note }
    }
  });

beforeEach(() => {
  azure = fakeAzure();
  modelRequests = [];
  vi.stubEnv("AZURE_TRANSLATOR_KEY", "translator-test-placeholder");
  vi.stubEnv("WORKERS_AI_API_TOKEN", "token");
  vi.stubEnv("WORKERS_AI_ACCOUNT_ID", "account");
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  stubServices();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("release titles", () => {
  it("keeps the user facing commits of the presence, once, without their prefix", () => {
    expect(releaseTitles("youtube-music", changes, context.prTitle)).toEqual(["Reset the timer when the track changes", "Show the album name"]);
  });

  it("takes the pull request title only when its scope matches", () => {
    expect(releaseTitles("youtube", undefined, context.prTitle)).toEqual([]);
    expect(releaseTitles("youtube", undefined, "feat(youtube): show live viewers")).toEqual(["Show live viewers"]);
    expect(releaseTitles("youtube", undefined, "chore(youtube): tidy")).toEqual([]);
  });
});

describe("note checks", () => {
  it("accepts one or two plain sentences", () => {
    expect(isPlainNote(written)).toBe(true);
    expect(isPlainNote("Chess.com games now show the clock. Replays are detected too.")).toBe(true);
  });

  it.each([
    ["empty", " "],
    ["too long", `${"a".repeat(200)}.`],
    ["two lines", "First.\nSecond."],
    ["three sentences", "One. Two. Three."],
    ["bold", "The **timer** restarts."],
    ["code", "The `timer` restarts."],
    ["heading", "## Timer"],
    ["list", "- The timer restarts."],
    ["Markdown link", "See [here](x)."],
    ["URL", "See https://nowly.me for details."],
    ["web address", "See www.nowly.me for details."],
    ["mention", "Thanks @someone for the timer."],
    ["issue reference", "Fixes #46."],
    ["file name", "Updated presence.ts for the timer."],
    ["path", "Moved src/utils/player here."],
    ["commit prefix", "fix(youtube): the timer restarts."],
    ["bare commit prefix", "feat: the timer restarts."]
  ])("rejects a note with %s", (_, note) => {
    expect(isPlainNote(note)).toBe(false);
  });
});

describe("changelog service", () => {
  it("writes one English note from the commit titles and translates it into the other locales", async () => {
    const { changelog, aiGenerated } = await generateChangelog(context);

    expect(aiGenerated).toBe(true);
    expect(changelog["en-US"]).toBe(written);
    expect(changelog["fr-FR"]).toBe(`fr: ${written}`);
    expect(changelog["pt-BR"]).toBe(`pt: ${written}`);
    expect(Object.keys(changelog)).toHaveLength(SUPPORTED_LOCALES.length);
    expect(azure.requests).toHaveLength(1);
    expect(azure.requests[0].to).toHaveLength(SUPPORTED_LOCALES.length - 1);
    expect(modelRequests).toHaveLength(1);

    const [, user] = (
      JSON.parse(modelRequests[0]) as {
        messages: Array<{
          content: string;
        }>;
      }
    ).messages;
    expect(JSON.parse(user.content)).toEqual({
      presence: "YouTube Music",
      commits: ["Reset the timer when the track changes", "Show the album name"],
      changedAreas: ["behavior"]
    });
    expect(modelRequests[0]).not.toContain("src/Y/");
  });

  it.each([
    [
      "rejected",
      answering("See https://evil.example")
    ],
    [
      "unreadable",
      () =>
        Response.json({
          success: true,
          result: { response: "not json" }
        })
    ],
    ["unavailable", () => new Response("{}", { status: 500 })]
  ])("uses two cleaned commit titles when the model answer is %s", async (_, model) => {
    stubServices(model);
    const { changelog, aiGenerated } = await generateChangelog({
      ...context,
      changes: `${changes}\n4152637 fix(youtube-music): read the artist`
    });

    expect(aiGenerated).toBe(false);
    expect(changelog["en-US"]).toBe("Reset the timer when the track changes. Show the album name.");
    expect(changelog["de-DE"]).toBe("de: Reset the timer when the track changes. Show the album name.");
  });

  it("uses the titles when the model is not configured", async () => {
    vi.stubEnv("WORKERS_AI_API_TOKEN", "");
    const { changelog, aiGenerated } = await generateChangelog(context);
    expect(aiGenerated).toBe(false);
    expect(changelog["en-US"]).toBe("Reset the timer when the track changes. Show the album name.");
    expect(modelRequests).toEqual([]);
  });

  const template = "Improved YouTube Music activity detection and Discord updates.";

  it("keeps the template without a usable commit title and asks nothing", async () => {
    for (const changed of [undefined, "a1b2c3d chore(youtube-music): tidy"]) {
      const result = await generateChangelog({
        ...context,
        changes: changed,
        prTitle: undefined
      });
      expect(result).toMatchObject({
        aiGenerated: false,
        changelog: { "en-US": template }
      });
    }

    expect(modelRequests).toEqual([]);
    expect(azure.requests).toEqual([]);
  });

  it("keeps the template when no title can be shown and the model fails", async () => {
    stubServices(() => new Response("{}", { status: 500 }));
    const result = await generateChangelog({
      ...context,
      changes: "a1b2c3d fix(youtube-music): repair presence.ts",
      prTitle: undefined
    });
    expect(result.changelog["en-US"]).toBe(template);
    expect(azure.requests).toEqual([]);
  });

  it("keeps the template when the translation fails or is not configured", async () => {
    vi.stubEnv("AZURE_TRANSLATOR_KEY", "");
    expect(await generateChangelog(context)).toMatchObject({
      aiGenerated: false,
      changelog: { "en-US": template }
    });
    expect(modelRequests).toEqual([]);

    vi.stubEnv("AZURE_TRANSLATOR_KEY", "translator-test-placeholder");
    azure.fetch.mockImplementation(async () => new Response("{}", { status: 400 }));
    expect(await generateChangelog(context)).toMatchObject({
      aiGenerated: false,
      changelog: { "en-US": template }
    });
  });

  it("summarizes changed file categories without leaking a diff", async () => {
    const { changelog } = await generateChangelog({
      slug: "twitch",
      type: "modified",
      name: "Twitch",
      changedFiles: ["src/T/Twitch/locales/fr-FR.json", "src/T/Twitch/presence.ts"]
    });

    expect(changelog["en-US"]).toBe("Added localized activity text and completed translations for Twitch.");
    expect(Object.keys(changelog)).toHaveLength(11);
    expect(changelog["de-DE"]).toBe("Lokalisierte Aktivitätstexte und vollständige Übersetzungen für Twitch hinzugefügt.");
    expect(changelog["ja-JP"]).toBe("Twitchのローカライズされたアクティビティテキストと翻訳を追加しました。");
    expect(changelog["en-US"]).not.toContain("diff --git");
  });

  it("uses localized descriptions for new presences, whatever the commits say", async () => {
    const { changelog, aiGenerated } = await generateChangelog({
      slug: "example",
      type: "new",
      name: "Example",
      changes: "a1b2c3d feat(example): add the presence",
      names: { "fr-FR": "Exemple" },
      descriptions: {
        "en-US": "Watch videos",
        "fr-FR": "Regarder des vidéos"
      }
    });

    expect(aiGenerated).toBe(false);
    expect(changelog["en-US"]).toBe("Add Example presence - Watch videos");
    expect(changelog["fr-FR"]).toBe("Ajout de Exemple - Regarder des vidéos");
    expect(changelog["es-ES"]).toBe("Añadir Example - Watch videos");
    expect(modelRequests).toEqual([]);
  });

  it("keeps explicit changelog text stable across supported locales", () => {
    const changelog = translateChangelog("Fixed playback");

    expect(Object.values(changelog).every((value) => value === "Fixed playback")).toBe(true);
  });
});