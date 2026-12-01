import { NOWLY_DISCORD_APP_ID } from "@nowly/shared/discord-app";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { broadcastActiveTab, handleActivityUpdate, resumeStoredActivityIfAllowed } from "@/background/managers/activity-manager";
import { setFocusedTabId, upsertTabPresence } from "@/background/services/background-context";
import { setMultiActivitySupport } from "@/background/services/host-capabilities";
import { acceptLegalDocuments } from "@/background/services/legal-documents";
import { postNative } from "@/background/services/native";
import { setCustomActivities } from "@/background/storage/custom-activities.store";
import { STORAGE_KEYS } from "@/background/storage/keys";
import { getCurrentActivity } from "@/background/storage/presences.store";
import { DEFAULT_SETTINGS, setSettings } from "@/background/storage/settings.store";
import { emptyCustomActivityDraft } from "@/shared/custom-activity";
import { installChromeMock } from "@/test/chrome-mock";

vi.mock("@/background/services/native", async (original) => ({
  ...(await original<typeof import("@/background/services/native")>()),
  postNative: vi.fn(() => true)
}));
vi.mock("@/background/storage/support.store", () => ({ recordUsageDay: vi.fn(async () => {}) }));
vi.mock("@/background/telemetry", () => ({ trackProduct: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/background/runtime-logs", () => ({ addRuntimeLog: vi.fn() }));
vi.mock("@/background/services/release-security", () => ({ verifyPresenceRelease: vi.fn(async () => ({ ok: true })) }));

const YOUTUBE_APP = "1076862546658738236";
const PRIME_APP = "222222222222222222";

const show = async (tabId: number, slug: string, appId?: string) =>
  upsertTabPresence(tabId, {
    slug,
    presence: { name: slug },
    updatedAt: tabId,
    ...(appId ? { appId } : {})
  });

const sent = () => vi.mocked(postNative).mock.lastCall?.[0];

const entry = (slug: string, appId = NOWLY_DISCORD_APP_ID) => ({
  appId,
  presence: { name: slug }
});

const activateCustom = async (discordAppId?: string) => {
  const activity = {
    ...emptyCustomActivityDraft(),
    id: "focus",
    name: "Focus",
    discordAppId,
    createdAt: 1,
    updatedAt: 1
  };
  await setCustomActivities({
    items: [activity],
    activeId: activity.id,
    activatedAt: 1000
  });
};

describe("several activities at once", () => {
  beforeEach(async () => {
    installChromeMock();
    vi.stubGlobal("chrome", {
      ...globalThis.chrome,
      tabs: { query: vi.fn(async () => []) }
    });
    vi.clearAllMocks();
    setMultiActivitySupport(true);
    const dates = {
      tos: "2026-10-24",
      privacy: "2026-10-25"
    };
    await chrome.storage.local.set({
      [STORAGE_KEYS.legal]: {
        dates,
        checkedAt: 0
      }
    });
    await acceptLegalDocuments({
      dates,
      acceptTos: true,
      acknowledgePrivacy: true
    });
    setFocusedTabId(1);
    await setSettings(DEFAULT_SETTINGS);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("sends one activity per application, the selected one last", async () => {
    await show(1, "youtube", YOUTUBE_APP);
    await show(2, "prime-video", PRIME_APP);

    await broadcastActiveTab();

    expect(sent()).toEqual({
      type: "SET_ACTIVITIES",
      activities: [
        entry("prime-video", PRIME_APP),
        entry("youtube", YOUTUBE_APP)
      ]
    });
    expect(await getCurrentActivity()).toMatchObject({
      slug: "youtube",
      appId: YOUTUBE_APP,
      others: [{ slug: "prime-video" }]
    });
  });

  it("lets presences without an application share the Nowly one", async () => {
    await show(1, "twitch");
    await show(2, "github");

    await broadcastActiveTab();

    expect(sent()).toEqual({
      type: "SET_ACTIVITY",
      presence: { name: "twitch" }
    });
    expect((await getCurrentActivity())?.others).toBeUndefined();
  });

  it("keeps the selected activity only, under its application, when turned off", async () => {
    await setSettings({
      ...DEFAULT_SETTINGS,
      multiActivity: false
    });
    await show(1, "youtube", YOUTUBE_APP);
    await show(2, "twitch");

    await broadcastActiveTab();

    expect(sent()).toEqual({
      type: "SET_ACTIVITIES",
      activities: [entry("youtube", YOUTUBE_APP)]
    });
  });

  it("falls back to the single Nowly activity with an older host", async () => {
    setMultiActivitySupport(false);
    await show(1, "youtube", YOUTUBE_APP);
    await show(2, "twitch");

    await broadcastActiveTab();

    expect(sent()).toEqual({
      type: "SET_ACTIVITY",
      presence: { name: "youtube" }
    });
    expect((await getCurrentActivity())?.others).toBeUndefined();
  });

  it("holds at most five applications and always the selected one", async () => {
    for (let tab = 1; tab <= 7; tab++) await show(tab, `site-${tab}`, String(tab).repeat(18));

    await broadcastActiveTab();

    const message = sent();
    expect(message?.type === "SET_ACTIVITIES" ? message.activities.length : 0).toBe(5);
    expect(message?.type === "SET_ACTIVITIES" ? message.activities.at(-1)?.appId : "").toBe("1".repeat(18));
  });

  it("gives a custom activity the place of its application only", async () => {
    await show(1, "twitch");
    await show(2, "youtube", YOUTUBE_APP);
    await activateCustom();

    await broadcastActiveTab();

    const message = sent();
    expect(message?.type === "SET_ACTIVITIES" ? message.activities.map((item) => item.presence.name) : []).toEqual(["youtube", "Focus"]);

    await activateCustom(YOUTUBE_APP);
    await broadcastActiveTab();

    const replaced = sent();
    expect(replaced?.type === "SET_ACTIVITIES" ? replaced.activities.map((item) => [item.appId, item.presence.name]) : []).toEqual([
      [NOWLY_DISCORD_APP_ID, "twitch"],
      [YOUTUBE_APP, "Focus"]
    ]);
  });

  it("restores every stored activity", async () => {
    await show(1, "youtube", YOUTUBE_APP);
    await show(2, "prime-video", PRIME_APP);
    await broadcastActiveTab();
    const stored = {
      release: {},
      enabled: true
    };
    await chrome.storage.local.set({
      presences: {
        youtube: {
          ...stored,
          metadata: { category: "video" }
        },
        "prime-video": {
          ...stored,
          metadata: { category: "streaming" }
        }
      }
    });
    vi.mocked(postNative).mockClear();

    await resumeStoredActivityIfAllowed();

    expect(sent()).toEqual({
      type: "SET_ACTIVITIES",
      activities: [
        entry("prime-video", PRIME_APP),
        entry("youtube", YOUTUBE_APP)
      ]
    });
  });

  it.each([
    ["its declared application", YOUTUBE_APP, YOUTUBE_APP],
    ["the Nowly one without a declaration", undefined, NOWLY_DISCORD_APP_ID],
    ["nothing when the declaration is invalid", "123", null]
  ])("shows a presence under %s", async (_label, declared, expected) => {
    await chrome.storage.local.set({
      presences: {
        youtube: {
          metadata: { category: "video" },
          release: {
            metadata: {
              name: "YouTube",
              discordAppId: declared
            }
          },
          enabled: true
        }
      }
    });

    const result = await handleActivityUpdate("youtube", { details: "Video" }, 1);

    expect(result.ok).toBe(expected !== null);
    expect((await getCurrentActivity())?.appId ?? null).toBe(expected);
  });
});