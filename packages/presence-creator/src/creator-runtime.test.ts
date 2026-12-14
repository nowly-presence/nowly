import { describe, expect, it } from "vitest";
import { CREATOR_BUILTIN_STRINGS } from "./creator-builtin-strings";
import { generatePresenceSource } from "./creator-codegen";
import { createCondition, createConditionAction } from "./creator-conditions";
import { sampleCreatorDraft } from "./creator-fixtures";
import { creatorSettings, resolveCreatorActivity } from "./creator-runtime";
import type { CreatorConditionAction, CreatorDraft, CreatorExtraction, CreatorPage } from "./creator-types";

const ASSETS = {
  logo: "https://assets.example/logo.png",
  icon: "https://assets.example/icon.png"
};

const OPTIONS = {
  nowMs: 100_000,
  startedAtMs: 40_000,
  pageUrl: "https://example.com/watch",
  assets: ASSETS,
  showButtons: true,
  showBrowsing: false
};

const VALUES = {
  title: "Lo-fi beats",
  channel: "Nowly Radio",
  poster: "https://img.example.com/poster.jpg",
  videoId: "abc123"
};

const extraction = (page: CreatorPage, values: Record<string, string> = VALUES, media?: CreatorExtraction["media"]): CreatorExtraction => ({
  url: "https://example.com/watch",
  values: page.variables.map((variable) => ({
    variableId: variable.id,
    value: values[variable.name]
  })),
  media
});

const resolve = (
  draft: CreatorDraft,
  pathname = "/watch",
  values: Record<string, string> = VALUES,
  options: Partial<typeof OPTIONS> = {},
  media?: CreatorExtraction["media"]
) => resolveCreatorActivity(draft, pathname, extraction(draft.pages[0], values, media), "en-US", { ...OPTIONS, ...options });

const withRule = (build: (page: CreatorPage) => CreatorConditionAction): CreatorDraft => {
  const draft = sampleCreatorDraft();
  const [watch, ...rest] = draft.pages;
  const condition = {
    ...createCondition(watch.variables[0].id),
    type: "boolean" as const,
    operator: "exists" as const,
    actions: [build(watch)]
  };
  const missing = {
    ...createCondition(watch.variables[0].id),
    id: "missing-title",
    type: "boolean" as const,
    operator: "missing" as const,
    actions: [build(watch)]
  };
  return {
    ...draft,
    pages: [
      {
        ...watch,
        conditions: [condition, missing]
      },
      ...rest
    ]
  };
};

const action = (page: CreatorPage, kind: CreatorConditionAction["kind"], patch: Record<string, unknown> = {}): CreatorConditionAction =>
  ({ ...createConditionAction(kind, page), ...patch }) as CreatorConditionAction;

describe("resolveCreatorActivity", () => {
  it("uses the first matching page", () => {
    const draft = sampleCreatorDraft();
    const second = {
      ...draft.pages[0],
      id: "second",
      details: { "en-US": "Second" }
    };

    expect(
      resolve({
        ...draft,
        pages: [...draft.pages, second]
      })?.details
    ).toBe("Watching Lo-fi beats");
  });

  it("clears when no page matches and browsing is off", () => {
    expect(resolve(sampleCreatorDraft(), "/about")).toBeNull();
    expect(
      resolve(
        {
          ...sampleCreatorDraft(),
          browsingFallback: false
        },
        "/about",
        VALUES,
        { showBrowsing: true }
      )
    ).toBeNull();
  });

  it("shows the browsing fallback when enabled", () => {
    expect(resolve(sampleCreatorDraft(), "/about", VALUES, { showBrowsing: true })).toEqual({
      details: "Example Tube",
      state: CREATOR_BUILTIN_STRINGS["en-US"].browsing,
      largeImageKey: ASSETS.logo,
      type: 3
    });
  });

  it("clears when a condition hides the presence", () => {
    expect(resolve(withRule((page) => action(page, "hidePresence")))).toBeNull();
  });

  it("clears when a first line variable is missing", () => {
    expect(resolve(sampleCreatorDraft(), "/watch", { channel: "Nowly Radio" })).toBeNull();
  });

  it("keeps the activity when a condition replaces the missing first line", () => {
    const draft = withRule((page) =>
      action(page, "details", {
        text: { "en-US": "Idle" }
      })
    );

    expect(resolve(draft, "/watch", {})?.details).toBe("Idle");
  });

  it("drops buttons when they are turned off", () => {
    expect(resolve(sampleCreatorDraft())?.buttons).toEqual([
      {
        label: "Watch video",
        url: "https://example.com/v/abc123"
      }
    ]);
    expect(resolve(sampleCreatorDraft(), "/watch", VALUES, { showButtons: false })?.buttons).toBeUndefined();
  });

  it("falls back to the logo and shows no small image by default", () => {
    const activity = resolve(sampleCreatorDraft(), "/watch", { title: "Lo-fi beats" });

    expect(activity?.largeImageKey).toBe(ASSETS.logo);
    expect(activity?.smallImageKey).toBeUndefined();
  });

  it("shows the small image set on the page", () => {
    const draft = sampleCreatorDraft();
    const [watch, ...rest] = draft.pages;
    const pages = [
      {
        ...watch,
        smallImage: { kind: "icon" as const }
      },
      ...rest
    ];

    expect(resolve({ ...draft, pages })?.smallImageKey).toBe(ASSETS.icon);
    expect(generatePresenceSource({ ...draft, pages })).toContain("smallImageKey: Assets.Icon,");
  });

  it("shows the icon for an icon small image action", () => {
    const draft = withRule((page) =>
      action(page, "smallImage", {
        image: { kind: "icon" }
      })
    );

    expect(resolve(draft)?.smallImageKey).toBe(ASSETS.icon);
  });

  it("shows the time on the page when media mode has no media element", () => {
    expect(resolve(sampleCreatorDraft())?.startTimestamp).toBe(40);
  });

  it("shows the writing language second line when a translation is missing", () => {
    const draft = sampleCreatorDraft();
    const [watch, ...rest] = draft.pages;
    const untranslated = {
      ...draft,
      pages: [
        {
          ...watch,
          state: { "en-US": "by {channel}" }
        },
        ...rest
      ]
    };

    expect(resolveCreatorActivity(untranslated, "/watch", extraction(watch), "fr-FR", OPTIONS)?.state).toBe("by Nowly Radio");
  });

  it("shows no timestamps for paused media", () => {
    const activity = resolve(
      sampleCreatorDraft(),
      "/watch",
      VALUES,
      {},
      {
        currentTime: 5,
        duration: 10,
        paused: true
      }
    );

    expect(activity?.startTimestamp).toBeUndefined();
    expect(activity?.endTimestamp).toBeUndefined();
  });
});

describe("creatorSettings", () => {
  it("declares the generated settings with localized labels", () => {
    expect(creatorSettings(sampleCreatorDraft())).toMatchObject({
      showButtons: {
        type: "boolean",
        default: true,
        label: { "en-US": CREATOR_BUILTIN_STRINGS["en-US"].showButtonsLabel }
      },
      showBrowsing: {
        type: "boolean",
        default: false,
        description: { "fr-FR": CREATOR_BUILTIN_STRINGS["fr-FR"].showBrowsingDescription }
      }
    });
  });

  it("declares nothing without buttons or browsing", () => {
    const draft = sampleCreatorDraft();

    expect(
      creatorSettings({
        ...draft,
        browsingFallback: false,
        pages: draft.pages.map((page) => ({
          ...page,
          buttons: []
        }))
      })
    ).toEqual({});
  });
});