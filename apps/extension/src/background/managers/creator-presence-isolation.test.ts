import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleActivityUpdate } from "@/background/managers/activity-manager";
import { bulkTogglePresences, bulkUninstallPresences, checkUpdates, fetchPresenceEngagement, installPresence, setPresenceLike, togglePresence, uninstallPresence } from "@/background/managers/presence-manager";
import { handleGetPresences, handleSetPresenceSettings } from "@/background/router/handlers/presences.handlers";
import { registerPresenceScript } from "@/background/runtime/presence-scripts";
import { sendActiveHeartbeat } from "@/background/services/active-heartbeat";
import { syncDeviceState } from "@/background/services/device-sync";
import { verifyPresenceRelease } from "@/background/services/release-security";
import { STORAGE_KEYS } from "@/background/storage/keys";
import type { StoredPresence } from "@/shared/types";
import { sampleCreatorDraft } from "@nowly/presence-creator/creator-fixtures";

const SLUG = "local-0a1b2c3d";

const injector = vi.hoisted(() => ({
  register: vi.fn(
    async (_script: {
      js: {
        code: string;
      }[];
    }) => {}
  ),
  unregister: vi.fn(async () => {}),
  getRegistered: vi.fn(async () => [])
}));

vi.mock("@/background/runtime/presence-injection", () => ({ presenceInjector: injector }));
vi.mock("@/background/services/release-security", () => ({
  verifyPresenceRelease: vi.fn(async () => ({
    ok: false,
    error: "RELEASE_SIGNATURE_MISSING"
  }))
}));
vi.mock("@/background/telemetry", () => ({ trackProduct: vi.fn(async () => {}) }));
vi.mock("@/background/runtime-logs", () => ({ addRuntimeLog: vi.fn() }));

const metadata = {
  slug: SLUG,
  name: "Private title",
  author: { name: "" },
  description: {},
  url: ["private.example"],
  color: "#000000",
  category: "video" as const
};

const creator = (enabled = true): StoredPresence => ({
  metadata,
  release: {
    slug: SLUG,
    version: "1",
    metadata,
    bundle: "stored-code",
    sha256: "",
    metadataHash: "",
    signature: "",
    signedAt: ""
  },
  creator: {
    draftId: "0a1b2c3d",
    updatedAt: 1,
    draft: sampleCreatorDraft()
  },
  enabled,
  installedAt: 1,
  source: "creator"
});

const storage = new Map<string, unknown>();
const requests: {
  url: string;
  body: string;
}[] = [];

const area = () => ({
  get: vi.fn(async (keys: string | string[] | Record<string, unknown> | null) => {
    const names = typeof keys === "string" ? [keys] : Array.isArray(keys) ? keys : keys ? Object.keys(keys) : [...storage.keys()];
    return Object.fromEntries(
      names.flatMap((name) =>
        storage.has(name)
          ? [
              [
                name,
                structuredClone(storage.get(name))
              ]
            ]
          : []
      )
    );
  }),
  set: vi.fn(async (values: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(values)) storage.set(key, structuredClone(value));
  }),
  remove: vi.fn(async () => {})
});

const leaked = () => requests.filter(({ url, body }) => url.includes(SLUG) || body.includes(SLUG));

beforeEach(() => {
  vi.clearAllMocks();
  storage.clear();
  requests.length = 0;
  storage.set(STORAGE_KEYS.presences, { [SLUG]: creator() });
  vi.stubGlobal("chrome", {
    runtime: {
      sendMessage: vi.fn(async () => {}),
      getURL: (path: string) => `chrome-extension://id/${path}`,
      getManifest: () => ({ version: "1.0.0" }),
      setUninstallURL: vi.fn(),
      connectNative: vi.fn(() => ({
        postMessage: vi.fn(),
        disconnect: vi.fn(),
        onMessage: { addListener: vi.fn() },
        onDisconnect: { addListener: vi.fn() }
      })),
      onMessage: { addListener: vi.fn() }
    },
    storage: {
      local: area(),
      session: area()
    },
    tabs: {
      query: vi.fn(async () => []),
      sendMessage: vi.fn(async () => {})
    },
    i18n: {
      getUILanguage: () => "en"
    }
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async (url: string, init?: {
        body?: unknown;
      }) => {
        requests.push({
          url,
          body: typeof init?.body === "string" ? init.body : ""
        });
        return new Response(url.endsWith("creator-runtime.js") ? "packaged-runtime" : "{}", { status: 200 });
      }
    )
  );
});

describe("creator presence isolation", () => {
  it("registers the packaged runtime with data, without a signature or the stored bundle", async () => {
    expect(await registerPresenceScript(SLUG, creator())).toEqual({ ok: true });

    const code = injector.register.mock.calls[0][0].js[0].code;
    expect(code).toContain("const __CREATOR_DATA__ = ");
    expect(code).toContain("packaged-runtime");
    expect(code).not.toContain("stored-code");
    expect(verifyPresenceRelease).not.toHaveBeenCalled();
  });

  it("rejects a creator source from the install path", async () => {
    expect(
      await installPresence({
        slug: SLUG,
        release: creator().release,
        source: "creator"
      })
    ).toEqual({
      ok: false,
      error: "PRESENCE_SOURCE_INVALID"
    });
    expect(verifyPresenceRelease).not.toHaveBeenCalled();
  });

  it("accepts its activity without a signature check", async () => {
    expect(await handleActivityUpdate(SLUG, { details: "Watching" }, 1)).toEqual({ ok: true });
    expect(verifyPresenceRelease).not.toHaveBeenCalled();
    expect(leaked()).toEqual([]);
  });

  it("is left out of device sync, heartbeat and update checks", async () => {
    await syncDeviceState();
    await sendActiveHeartbeat([SLUG]);
    expect(await checkUpdates()).toEqual({});
    expect(leaked()).toEqual([]);
  });

  it("sends no slug when toggled or uninstalled", async () => {
    await togglePresence({
      slug: SLUG,
      enabled: false
    });
    await bulkTogglePresences([SLUG], true);
    await bulkTogglePresences([SLUG], false);
    await uninstallPresence({ slug: SLUG });
    storage.set(STORAGE_KEYS.presences, { [SLUG]: creator() });
    await bulkUninstallPresences([SLUG]);

    expect(leaked()).toEqual([]);
    expect(storage.get(STORAGE_KEYS.presences)).toEqual({});
  });

  it("hides it from web pages but not from the side panel", async () => {
    expect(
      await handleGetPresences(undefined, {
        tab: { url: "https://nowly.me/library" }
      } as chrome.runtime.MessageSender)
    ).toEqual({});
    expect(Object.keys(await handleGetPresences(undefined, {}))).toEqual([SLUG]);
  });

  it("registers again when its settings change", async () => {
    storage.set(STORAGE_KEYS.presences, {
      [SLUG]: {
        ...creator(),
        release: {
          ...creator().release,
          bundle: ""
        }
      }
    });
    await handleSetPresenceSettings(
      {
        slug: SLUG,
        partial: { showButtons: false }
      },
      {}
    );
    await vi.waitFor(() => expect(injector.register).toHaveBeenCalled());
  });

  it("sends no slug for likes or engagement", async () => {
    await fetchPresenceEngagement(SLUG);
    expect(await setPresenceLike(SLUG, true)).toEqual({
      ok: false,
      count: 0
    });
    expect(leaked()).toEqual([]);
  });
});