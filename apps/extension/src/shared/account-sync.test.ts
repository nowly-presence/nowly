import { describe, expect, it } from "vitest";
import { hasMeaningfulLocalData, mergeSyncValue, mergeThreeWay, projectPresences, projectPresenceSettings, projectSettings, syncEqual } from "@/shared/account-sync";
import type { ExtensionSettings, InstalledPresences, StoredPresence } from "@/shared/types";

const stored = (overrides: Partial<StoredPresence>): StoredPresence => ({
  metadata: {
    slug: "youtube",
    name: "YouTube",
    author: { name: "Nowly" },
    description: { "en-US": "Video" },
    url: ["youtube.com"],
    color: "#ff0000",
    category: "video"
  },
  release: {
    slug: "youtube",
    version: "1.0.0",
    metadata: {
      slug: "youtube",
      name: "YouTube",
      author: { name: "Nowly" },
      description: { "en-US": "Video" },
      url: ["youtube.com"],
      color: "#ff0000",
      category: "video"
    },
    bundle: "",
    sha256: "",
    metadataHash: "",
    signature: "",
    signedAt: ""
  },
  enabled: true,
  installedAt: 1000,
  ...overrides
});

describe("projection helpers", () => {
  it("projects settings: syncs timer preference, excludes local session timers and device-only keys", () => {
    expect(
      projectSettings({
        presenceDisplayMode: "category",
        suggestPresences: true,
        preserveSiteTimer: true
      })
    ).toEqual({
      presenceDisplayMode: "category",
      suggestPresences: true,
      preserveSiteTimer: true
    });

    const settings: ExtensionSettings = {
      presenceDisplayMode: "grid",
      suggestPresences: false,
      appearance: "dark",
      developerMode: true,
      customApiBaseUrl: "http://localhost:3001",
      presencePaused: true
    };
    expect(projectSettings(settings)).toEqual({
      presenceDisplayMode: "grid",
      suggestPresences: false,
      appearance: "dark"
    });
  });

  it("projects presences: keeps store presences without bundle/snooze, filters local/bundled, and preserves cross-device pending", () => {
    const presences: InstalledPresences = {
      youtube: stored({
        snoozeUntil: 99,
        schedule: {
          days: [1, 2],
          start: "09:00",
          end: "17:00"
        }
      }),
      twitch: stored({
        enabled: false,
        installedAt: 2000.4
      }),
      local: stored({ source: "local" }),
      bundled: stored({ source: "bundle" })
    };
    expect(projectPresences(presences)).toEqual([
      {
        slug: "twitch",
        enabled: false,
        installedAt: 2000
      },
      {
        slug: "youtube",
        enabled: true,
        installedAt: 1000,
        schedule: {
          days: [1, 2],
          start: "09:00",
          end: "17:00"
        }
      }
    ]);

    expect(
      projectPresences(
        {},
        {
          spotify: {
            slug: "spotify",
            enabled: true,
            installedAt: 5
          }
        }
      )
    ).toEqual([
      {
        slug: "spotify",
        enabled: true,
        installedAt: 5
      }
    ]);
  });

  it("projects presence settings: drops server-rejected keys and empty records", () => {
    expect(
      projectPresenceSettings({
        youtube: {
          lang: "fr",
          cover: true,
          list: ["a"]
        },
        twitch: {
          nested: { a: 1 }
        }
      })
    ).toEqual({
      youtube: {
        lang: "fr",
        cover: true
      }
    });
  });
});

describe("mergeThreeWay", () => {
  it.each([
    [
      "takes the remote value when the local one is unchanged",
      { appearance: "light" },
      { appearance: "light" },
      { appearance: "dark" },
      { appearance: "dark" }
    ],
    [
      "keeps changes made to different fields on each side",
      {
        appearance: "light",
        suggestPresences: true
      },
      {
        appearance: "dark",
        suggestPresences: true
      },
      {
        appearance: "light",
        suggestPresences: false
      },
      {
        appearance: "dark",
        suggestPresences: false
      }
    ],
    [
      "lets the local write win on the same field",
      { appearance: "light" },
      { appearance: "dark" },
      { appearance: "system" },
      { appearance: "dark" }
    ],
    [
      "treats arrays as single values",
      ["a"],
      ["a", "b"],
      ["c"],
      ["a", "b"]
    ]
  ])("%s", (_case, base, local, remote, expected) => {
    expect(mergeThreeWay(base, local, remote)).toEqual(expected);
  });
});

describe("mergeSyncValue", () => {
  it("merges presences by slug, with installs and uninstalls from both sides", () => {
    const base = [
      {
        slug: "youtube",
        enabled: true,
        installedAt: 1
      },
      {
        slug: "twitch",
        enabled: true,
        installedAt: 2
      }
    ];
    const local = [
      {
        slug: "youtube",
        enabled: false,
        installedAt: 1
      },
      {
        slug: "twitch",
        enabled: true,
        installedAt: 2
      },
      {
        slug: "spotify",
        enabled: true,
        installedAt: 3
      }
    ];
    const remote = [
      {
        slug: "youtube",
        enabled: true,
        installedAt: 1
      },
      {
        slug: "netflix",
        enabled: true,
        installedAt: 4
      }
    ];
    expect(mergeSyncValue("presences", base, local, remote)).toEqual([
      {
        slug: "netflix",
        enabled: true,
        installedAt: 4
      },
      {
        slug: "spotify",
        enabled: true,
        installedAt: 3
      },
      {
        slug: "youtube",
        enabled: false,
        installedAt: 1
      }
    ]);
  });

  it("merges presence settings per presence and per field", () => {
    expect(
      mergeSyncValue(
        "presenceSettings",
        {
          youtube: {
            lang: "en",
            cover: true
          }
        },
        {
          youtube: {
            lang: "fr",
            cover: true
          }
        },
        {
          youtube: {
            lang: "en",
            cover: false
          },
          twitch: { chat: true }
        }
      )
    ).toEqual({
      youtube: {
        lang: "fr",
        cover: false
      },
      twitch: { chat: true }
    });
  });

  it("never forgets a feature reveal and keeps the first time it was seen", () => {
    expect(
      mergeSyncValue(
        "featureReveals",
        {},
        {
          "account-sync": 20,
          a: 1
        },
        {
          "account-sync": 10,
          b: 2
        }
      )
    ).toEqual({
      "account-sync": 10,
      a: 1,
      b: 2
    });
  });

  it("applies the remote value as is on a first sync without local changes", () => {
    expect(mergeSyncValue("settings", undefined, undefined, { appearance: "dark" })).toEqual({ appearance: "dark" });
  });
});

describe("helpers", () => {
  it("compares values independently of key order", () => {
    expect(
      syncEqual(
        {
          a: 1,
          b: 2
        },
        {
          b: 2,
          a: 1
        }
      )
    ).toBe(true);
    expect(syncEqual(undefined, null)).toBe(true);
  });

  it("only asks which data to keep when this device has presences or presence settings", () => {
    expect(
      hasMeaningfulLocalData({
        presences: [],
        presenceSettings: {}
      })
    ).toBe(false);
    expect(
      hasMeaningfulLocalData({
        presences: [
          {
            slug: "a",
            enabled: true,
            installedAt: 1
          }
        ],
        presenceSettings: {}
      })
    ).toBe(true);
    expect(
      hasMeaningfulLocalData({
        presences: [],
        presenceSettings: {
          a: { language: "fr" }
        }
      })
    ).toBe(true);
  });
});
describe("creator presences", () => {
  it("never leaves the device", () => {
    const presences: InstalledPresences = { "local-0a1b2c3d": stored({ source: "creator" }) };

    expect(projectPresences(presences)).toEqual([]);
    expect(
      projectPresenceSettings({
        "local-0a1b2c3d": { showButtons: false },
        "local-news": { showButtons: false }
      })
    ).toEqual({
      "local-news": { showButtons: false }
    });
    expect(
      projectSettings({
        presenceDisplayMode: "grid",
        suggestPresences: false,
        presenceLanguages: {
          "local-0a1b2c3d": "fr-FR",
          youtube: "fr-FR"
        },
        activityPriorityOrder: ["local-0a1b2c3d", "youtube"]
      })
    ).toEqual({
      presenceDisplayMode: "grid",
      suggestPresences: false,
      presenceLanguages: { youtube: "fr-FR" },
      activityPriorityOrder: ["youtube"]
    });
  });
});