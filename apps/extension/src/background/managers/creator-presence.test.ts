import { beforeEach, describe, expect, it, vi } from "vitest";
import { activateCreatorPresence, activateSubmissionTest, followCreatorDrafts, refreshCreatorImages } from "@/background/managers/creator-presence";
import { uninstallPresence } from "@/background/managers/presence-manager";
import { fetchSubmissionDetail } from "@/background/services/admin-api";
import { registerPresenceScript, unregisterPresenceScript } from "@/background/runtime/presence-scripts";
import { touchCustomAsset, uploadCustomAsset } from "@/background/services/custom-assets-api";
import { legalDocumentsPending } from "@/background/services/legal-documents";
import { STORAGE_KEYS } from "@/background/storage/keys";
import { CREATOR_DRAFTS_KEY } from "@/shared/creator/creator-storage";
import type { InstalledPresences } from "@/shared/types";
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
vi.mock("@/background/services/admin-api", () => ({ fetchSubmissionDetail: vi.fn() }));
vi.mock("@/background/runtime-logs", () => ({ addRuntimeLog: vi.fn() }));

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

const saveDraftsCalls = () => vi.mocked(chrome.storage.local.set).mock.calls.filter(([values]) => CREATOR_DRAFTS_KEY in values).length;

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

describe("activateCreatorPresence", () => {
  it("uploads the images, stores and registers the presence", async () => {
    expect(await activateCreatorPresence("0a1b2c3d")).toEqual({
      ok: true,
      imagesPending: false
    });
    expect(installed()[SLUG]).toMatchObject({
      source: "creator",
      enabled: true,
      creator: {
        draftId: "0a1b2c3d",
        updatedAt: 10,
        logoUrl: "https://assets.example/a.png",
        iconUrl: "https://assets.example/a.png"
      }
    });
    expect(registerPresenceScript).toHaveBeenCalledWith(SLUG, expect.objectContaining({ source: "creator" }));
  });

  it("refuses an unknown or invalid draft", async () => {
    expect(await activateCreatorPresence("missing")).toEqual({
      ok: false,
      error: "DRAFT_NOT_FOUND"
    });
    saveDrafts(draft({ name: "" }));
    expect(await activateCreatorPresence("0a1b2c3d")).toEqual({
      ok: false,
      error: "DRAFT_INVALID"
    });
    expect(installed()).toEqual({});
  });

  it("stores nothing when user scripts are off", async () => {
    vi.stubGlobal("chrome", {
      ...chrome,
      userScripts: undefined
    });

    expect(await activateCreatorPresence("0a1b2c3d")).toEqual({
      ok: false,
      error: "USER_SCRIPTS_UNAVAILABLE"
    });
    expect(installed()).toEqual({});
    expect(uploadCustomAsset).not.toHaveBeenCalled();
  });

  it("stores nothing when registration fails", async () => {
    vi.mocked(registerPresenceScript).mockResolvedValue({
      ok: false,
      error: "BLOCKED"
    });

    expect(await activateCreatorPresence("0a1b2c3d")).toEqual({
      ok: false,
      error: "BLOCKED"
    });
    expect(installed()).toEqual({});
  });

  it("runs without images when the upload fails", async () => {
    vi.mocked(uploadCustomAsset).mockResolvedValue({
      ok: false,
      error: "NETWORK_ERROR"
    });

    expect(await activateCreatorPresence("0a1b2c3d")).toEqual({
      ok: true,
      imagesPending: true
    });
    expect(installed()[SLUG].creator?.logoUrl).toBeUndefined();
  });

  it("uploads nothing while legal documents are pending", async () => {
    vi.mocked(legalDocumentsPending).mockResolvedValue(true);

    expect(await activateCreatorPresence("0a1b2c3d")).toEqual({
      ok: true,
      imagesPending: true
    });
    expect(uploadCustomAsset).not.toHaveBeenCalled();
  });
});

describe("followCreatorDrafts", () => {
  beforeEach(async () => {
    await activateCreatorPresence("0a1b2c3d");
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
    await activateCreatorPresence("0a1b2c3d");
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
    await activateCreatorPresence("0a1b2c3d");
    vi.mocked(uploadCustomAsset).mockResolvedValue({
      ok: true,
      url: "https://assets.example/b.png",
      id: "b"
    });
    vi.mocked(registerPresenceScript).mockClear();
    await refreshCreatorImages();

    expect(installed()[SLUG].creator?.logoUrl).toBe("https://assets.example/b.png");
    expect(registerPresenceScript).toHaveBeenCalledTimes(1);
  });
});
describe("activateSubmissionTest", () => {
  const detail = () => {
    const { assets: _assets, ...definition } = draft();
    return {
      ok: true as const,
      data: {
        id: "submission-1",
        slug: "example-tube",
        kind: "create" as const,
        status: "submitted" as const,
        revision: 2,
        author: null,
        definition,
        assets: {
          logo: "https://cdn.example/logo.png",
          icon: "https://cdn.example/icon.png"
        },
        revisions: [],
        reviews: [],
        history: []
      }
    };
  };

  beforeEach(() => {
    saveDrafts();
    vi.mocked(fetchSubmissionDetail).mockResolvedValue(detail());
  });

  it("runs the submitted definition with its hosted images, without a draft or an upload", async () => {
    const result = await activateSubmissionTest("submission-1");

    expect(result.ok).toBe(true);
    expect(installed()[result.slug ?? ""]).toMatchObject({
      source: "creator",
      enabled: true,
      creator: {
        submissionId: "submission-1",
        updatedAt: 2,
        logoUrl: "https://cdn.example/logo.png",
        iconUrl: "https://cdn.example/icon.png"
      }
    });
    expect(result.slug).toMatch(/^local-[0-9a-f]{8}$/);
    expect(uploadCustomAsset).not.toHaveBeenCalled();
    expect(saveDraftsCalls()).toBe(0);
  });

  it("survives the draft follow and the image refresh", async () => {
    await activateSubmissionTest("submission-1");
    vi.mocked(registerPresenceScript).mockClear();
    await followCreatorDrafts();
    await refreshCreatorImages();

    expect(uninstallPresence).not.toHaveBeenCalled();
    expect(registerPresenceScript).not.toHaveBeenCalled();
    expect(touchCustomAsset).not.toHaveBeenCalled();
  });

  it("reports a submission that cannot be loaded or has no definition", async () => {
    vi.mocked(fetchSubmissionDetail).mockResolvedValueOnce({
      ok: false,
      error: "UNAUTHORIZED"
    });
    expect(await activateSubmissionTest("submission-1")).toEqual({
      ok: false,
      error: "UNAUTHORIZED"
    });

    const loaded = detail();
    vi.mocked(fetchSubmissionDetail).mockResolvedValueOnce({
      ...loaded,
      data: {
        ...loaded.data,
        definition: null
      }
    });
    expect(await activateSubmissionTest("submission-1")).toEqual({
      ok: false,
      error: "DRAFT_INVALID"
    });
    expect(installed()).toEqual({});
  });
});