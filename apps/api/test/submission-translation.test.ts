import { fitTranslation, shorten, translateDefinition } from "@/features/presence-submissions/submission-translation";
import { SUPPORTED_LOCALES } from "@nowly/locales";
import { BUTTON_LABEL_MAX_LENGTH, creatorDefinition, normalizeDraft, validateDraft } from "@nowly/presence-creator";
import { sampleCreatorDraft } from "@nowly/presence-creator/creator-fixtures";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeAzure } from "./azure.fixture";

vi.mock("@/shared/translation/pacing", () => ({
  waitForTurn: async () => undefined
}));

const english = () => ({
  ...creatorDefinition(sampleCreatorDraft()),
  translationMode: "auto" as const,
  locales: ["en-US" as const]
});

beforeEach(() => {
  vi.stubEnv("AZURE_TRANSLATOR_KEY", "translator-test-placeholder");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("translation helpers", () => {
  const source = {
    key: "x",
    text: "Watching {title} by {channel}",
    max: 128
  };

  it("accepts tokens in any order and collapses whitespace", () => {
    expect(fitTranslation(source, " {channel} :\n{title} ")).toBe("{channel} : {title}");
  });

  it("keeps the base text when a token is lost, renamed or the translation is empty", () => {
    for (const translated of ["Regarde une vidéo", "Regarde {titre} de {channel}", "  ", undefined]) {
      expect(fitTranslation(source, translated)).toBe(source.text);
    }
  });

  it("keeps the base text of a button that gets too long and cuts any other text at a word", () => {
    const translation = "Regarder la vidéo en cours maintenant";
    expect(
      fitTranslation(
        {
          key: "b",
          text: "Watch video",
          max: BUTTON_LABEL_MAX_LENGTH
        },
        translation
      )
    ).toBe("Watch video");
    expect(
      fitTranslation(
        {
          key: "d",
          text: "Watch video",
          max: 20
        },
        translation
      )
    ).toBe("Regarder la vidéo en");
  });

  it("keeps the base text when cutting loses a token", () => {
    expect(
      fitTranslation(
        {
          key: "d",
          text: "By {channel}",
          max: 20
        },
        "Une vidéo publiée par {channel}"
      )
    ).toBe("By {channel}");
  });

  it("shortens on a word boundary", () => {
    expect(shorten("Voir la vidéo maintenant", 12)).toBe("Voir la");
    expect(shorten("Court", 32)).toBe("Court");
  });
});

describe("translateDefinition", () => {
  it("translates every text into the repository languages with one request and switches to manual mode", async () => {
    const azure = fakeAzure();
    vi.stubGlobal("fetch", azure.fetch);
    const translated = await translateDefinition(english());

    expect(azure.requests).toHaveLength(1);
    expect(azure.requests[0].url.searchParams.get("from")).toBe("en");
    expect(azure.requests[0].to).toHaveLength(SUPPORTED_LOCALES.length - 1);
    expect(azure.requests[0].texts).toContain('Watching <span class="notranslate">{title}</span>');
    expect(translated).toMatchObject({
      translationMode: "manual",
      locales: [...SUPPORTED_LOCALES]
    });
    expect(translated.pages[0].details).toEqual(
      Object.fromEntries(SUPPORTED_LOCALES.map((locale) => [locale, locale === "en-US" ? "Watching {title}" : `${locale.split("-")[0]}: Watching {title}`]))
    );
    expect(translated.pages[0].buttons[0].label["es-ES"]).toBe("es: Watch video");
    expect(
      validateDraft(
        normalizeDraft({
          ...translated,
          assets: {
            thumbnail: "t",
            logo: "l",
            icon: "i",
            iconTransparent: true,
            thumbnailRightsConfirmed: true
          }
        })
      )
    ).toEqual([]);
  });

  it("protects the presence name", async () => {
    const azure = fakeAzure();
    vi.stubGlobal("fetch", azure.fetch);
    const definition = english();
    await translateDefinition({
      ...definition,
      description: { "en-US": `Shows ${definition.name} on Discord` }
    });
    expect(azure.requests[0].texts[0]).toContain(`<span class="notranslate">${definition.name}</span>`);
  });

  it("falls back to the base text for broken items", async () => {
    vi.stubGlobal("fetch", fakeAzure((html) => (html.includes("{channel}") ? "par la chaîne" : `ok ${html}`)).fetch);
    const translated = await translateDefinition(english());
    expect(translated.pages[0].state["fr-FR"]).toBe("by {channel}");
    expect(translated.description["fr-FR"]).toBe(`ok ${english().description["en-US"]}`);
  });

  it("fails when the translator refuses the request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 400 }))
    );
    await expect(translateDefinition(english())).rejects.toThrow("Azure Translator answered 400");
  });
});