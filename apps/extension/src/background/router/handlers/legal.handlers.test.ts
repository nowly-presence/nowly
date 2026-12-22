import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyLegalState } from "@nowly/shared/legal";
import { handleAcceptLegalDocuments, handleCheckLegalDocuments } from "@/background/router/handlers/legal.handlers";

const mocks = vi.hoisted(() => ({
  accept: vi.fn(),
  check: vi.fn(),
  broadcast: vi.fn()
}));

vi.mock("@/background/services/legal-documents", () => ({
  acceptLegalDocuments: mocks.accept,
  checkLegalDocuments: mocks.check,
  getLegalState: vi.fn()
}));
vi.mock("@/background/managers/activity-manager", () => ({ broadcastActiveTab: mocks.broadcast }));

const sender = {} as chrome.runtime.MessageSender;

describe("legal handlers", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.check.mockResolvedValue(emptyLegalState());
    mocks.broadcast.mockResolvedValue(undefined);
  });

  it("forwards a forced check from the side panel", async () => {
    await handleCheckLegalDocuments({ force: true }, sender);
    await handleCheckLegalDocuments(undefined, sender);

    expect(mocks.check.mock.calls).toEqual([
      [{ force: true }],
      [{ force: false }]
    ]);
  });

  it("still answers with the checked state when broadcasting the active tab fails", async () => {
    const checked = {
      ...emptyLegalState(),
      dates: {
        tos: "2026-10-24",
        privacy: "2026-10-25"
      }
    };
    mocks.check.mockResolvedValue(checked);
    mocks.broadcast.mockRejectedValue(new Error("no tab"));

    await expect(handleCheckLegalDocuments(undefined, sender)).resolves.toEqual(checked);
    expect(mocks.broadcast).toHaveBeenCalledOnce();
  });

  it("accepts a confirmation only from the side panel and the popup", async () => {
    const base = "chrome-extension://nowly/";
    vi.stubGlobal("chrome", {
      runtime: {
        id: "nowly",
        getURL: (path: string) => `${base}${path}`
      }
    });
    mocks.accept.mockResolvedValue({
      ok: true,
      state: emptyLegalState()
    });
    const input = {
      dates: {},
      acceptTos: true,
      acknowledgePrivacy: true
    };
    const accept = async (url: string | undefined, id = "nowly") => (await handleAcceptLegalDocuments(input, { id, url } as chrome.runtime.MessageSender)).ok;

    try {
      expect(await accept(`${base}sidepanel/index.html`)).toBe(true);
      expect(await accept(`${base}popup/index.html`)).toBe(true);
      expect(await accept(`${base}popup/index.html#frame-key`)).toBe(true);
      expect(mocks.accept).toHaveBeenCalledTimes(3);

      expect(await accept(`${base}sandbox/index.html`)).toBe(false);
      expect(await accept(`${base}popup/index.html.evil`)).toBe(false);
      expect(await accept("https://example.com/popup/index.html")).toBe(false);
      expect(await accept(undefined)).toBe(false);
      expect(await accept(`${base}popup/index.html`, "other")).toBe(false);
      expect(mocks.accept).toHaveBeenCalledTimes(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});