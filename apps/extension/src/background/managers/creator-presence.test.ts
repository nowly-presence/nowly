import { beforeEach, describe, expect, it, vi } from "vitest";
import { followCreatorDrafts, refreshCreatorImages, showCreatorImages } from "@/background/managers/creator-presence";
import { uninstallPresence } from "@/background/managers/presence-manager";
import { registerPresenceScript, unregisterPresenceScript } from "@/background/runtime/presence-scripts";
import { touchCustomAsset, uploadCustomAsset } from "@/background/services/custom-assets-api";
import { legalDocumentsPending } from "@/background/services/legal-documents";
import { STORAGE_KEYS } from "@/background/storage/keys";
import { CREATOR_DRAFTS_KEY } from "@/shared/creator/creator-storage";
import type { InstalledPresences } from "@/shared/types";
import { presenceSlug } from "@nowly/presence-creator/creator-draft";
import { sampleCreatorDraft } from "@nowly/presence-creator/creator-fixtures";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";

vi.mock("@/background/runtime/presence-scripts", () => ({
  registerPresenceScript: vi.fn(async () => ({ ok: true })),
  unregisterPresenceScript: vi.fn(async () => {})
}));
vi.mock("@/background/managers/presence-manager", () => ({
  uninstallPresence: vi.fn(async () => ({ ok: true })),
  broadcastPresencesChanged: vi.fn()
}));
vi.mock("@/background/services/custom-assets-api", () => ({
  uploadCustomAsset: vi.fn(),
  touchCustomAsset: vi.fn()
}));
vi.mock("@/background/services/legal-documents", () => ({ legalDocumentsPending: vi.fn(async () => false) }));
vi.mock("@/background/runtime-logs", () => ({ addRuntimeLog: vi.fn() }));
vi.mock("@/background/services/content-rules-draft", () => ({ checkDraftContent: vi.fn(async () => null) }));

const storage = new Map<string, unknown>();

const SLUG = "local-0a1b2c3d";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const draft = (patch: Partial<CreatorDraft> = {}): CreatorDraft => {
  const sample = sampleCreatorDraft();
  return {
    ...sample,
    id: "0a1b2c3d",
    updatedAt: 10,
    assets: {
      ...sample.assets,
      logo: PNG,
      icon: PNG
    },
    ...patch
  };
};

const saveDrafts = (...drafts: CreatorDraft[]) => storage.set(CREATOR_DRAFTS_KEY, Object.fromEntries(drafts.map((entry) => [entry.id, entry])));

const installed = () => (storage.get(STORAGE_KEYS.presences) ?? {}) as InstalledPresences;

beforeEach(() => {
  vi.clearAllMocks();
  storage.clear();
  saveDrafts(draft());
  vi.mocked(legalDocumentsPending).mockResolvedValue(false);
  vi.mocked(registerPresenceScript).mockResolvedValue({ ok: true });
  vi.mocked(uploadCustomAsset).mockResolvedValue({
    ok: true,
    url: "https://assets.example/a.png",
    id: "a"
  });
  vi.mocked(touchCustomAsset).mockResolvedValue({
    ok: true,
    url: "https://assets.example/a.png",
    id: "a"
  });
  vi.stubGlobal("chrome", {
    userScripts: {},
    storage: {
      local: {
        get: vi.fn(async (key: string) => (storage.has(key) ? { [key]: structuredClone(storage.get(key)) } : {})),
        set: vi.fn(async (values: Record<string, unknown>) => {
          for (const [key, value] of Object.entries(values)) storage.set(key, structuredClone(value));
        })
      }
    }
  });
});

let clock = 0;

const show = () => {
  clock += 120_000;
  return showCreatorImages(SLUG, clock);
};

const activate = async () => {
  await followCreatorDrafts();
  await show();
};

describe("automatic local presence", () => {
  it("stores and registers a valid draft without uploading anything", async () => {
    await followCreatorDrafts();

    expect(installed()[SLUG]).toMatchObject({
      source: "creator",
      enabled: true,
      creator: {
        draftId: "0a1b2c3d",
        updatedAt: 10
      }
    });
    expect(uploadCustomAsset).not.toHaveBeenCalled();
  });

  it("skips an invalid draft", async () => {
    saveDrafts(draft({ name: "" }));
    await followCreatorDrafts();

    expect(installed()).toEqual({});
  });

  it("stores nothing when user scripts are off", async () => {
    vi.stubGlobal("chrome", {
      ...chrome,
      userScripts: undefined
    });
    await followCreatorDrafts();

    expect(installed()).toEqual({});
  });

  it("stores nothing when registration fails", async () => {
    vi.mocked(registerPresenceScript).mockResolvedValue({
      ok: false,
      error: "BLOCKED"
    });
    await followCreatorDrafts();

    expect(installed()).toEqual({});
  });

  it("uploads the images the first time the presence shows", async () => {
    await activate();

    expect(installed()[SLUG].creator?.logoUrl).toBe("https://assets.example/a.png");
  });

  it("uploads nothing while legal documents are pending", async () => {
    vi.mocked(legalDocumentsPending).mockResolvedValue(true);
    await activate();

    expect(uploadCustomAsset).not.toHaveBeenCalled();
  });

  it("removes the local presence once the store version is installed", async () => {
    await followCreatorDrafts();
    storage.set(STORAGE_KEYS.presences, {
      ...installed(),
      [presenceSlug(draft().name)]: { source: "store" }
    });
    await followCreatorDrafts();

    expect(uninstallPresence).toHaveBeenCalledWith({ slug: SLUG });
  });
});

describe("followCreatorDrafts", () => {
  beforeEach(async () => {
    await activate();
    vi.clearAllMocks();
  });

  it("does nothing for an unchanged draft", async () => {
    await followCreatorDrafts();

    expect(registerPresenceScript).not.toHaveBeenCalled();
  });

  it("registers a newer valid draft without uploading the same images", async () => {
    saveDrafts(
      draft({
        updatedAt: 20,
        name: "Renamed"
      })
    );
    await followCreatorDrafts();

    expect(installed()[SLUG].metadata.name).toBe("Renamed");
    expect(registerPresenceScript).toHaveBeenCalledTimes(1);
    expect(uploadCustomAsset).not.toHaveBeenCalled();
  });

  it("keeps the last valid version of an invalid draft", async () => {
    saveDrafts(
      draft({
        updatedAt: 20,
        name: ""
      })
    );
    await followCreatorDrafts();

    expect(installed()[SLUG].creator?.updatedAt).toBe(10);
    expect(registerPresenceScript).not.toHaveBeenCalled();
  });

  it("does not register a disabled presence", async () => {
    storage.set(STORAGE_KEYS.presences, {
      [SLUG]: {
        ...installed()[SLUG],
        enabled: false
      }
    });
    saveDrafts(draft({ updatedAt: 20 }));
    await followCreatorDrafts();

    expect(installed()[SLUG]).toMatchObject({
      enabled: false,
      creator: { updatedAt: 20 }
    });
    expect(registerPresenceScript).not.toHaveBeenCalled();
    expect(unregisterPresenceScript).not.toHaveBeenCalled();
  });

  it("uninstalls the presence of a deleted draft", async () => {
    saveDrafts();
    await followCreatorDrafts();

    expect(uninstallPresence).toHaveBeenCalledWith({ slug: SLUG });
  });
});

describe("refreshCreatorImages", () => {
  it("keeps uploaded images alive without registering again", async () => {
    await activate();
    vi.clearAllMocks();
    await refreshCreatorImages();

    expect(touchCustomAsset).toHaveBeenCalled();
    expect(registerPresenceScript).not.toHaveBeenCalled();
  });

  it("uploads pending images and registers again", async () => {
    vi.mocked(uploadCustomAsset).mockResolvedValue({
      ok: false,
      error: "NETWORK_ERROR"
    });
    await activate();
    vi.mocked(uploadCustomAsset).mockResolvedValue({
      ok: true,
      url: "https://assets.example/b.png",
      id: "b"
    });
    vi.mocked(registerPresenceScript).mockClear();
    await show();

    expect(installed()[SLUG].creator?.logoUrl).toBe("https://assets.example/b.png");
    expect(registerPresenceScript).toHaveBeenCalledTimes(1);
  });
});