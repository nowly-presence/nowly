import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  url: "https://api.example.test",
  version: "2.6.3"
}));

vi.mock("@/background/services/api-state", () => ({
  getEffectiveApiUrl: () => api.url
}));

const storage: Record<string, unknown> = {};
const fetchMock = vi.fn();

const answer = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

const loadService = async () => import("@/background/services/extension-blocks");

beforeEach(() => {
  for (const key of Object.keys(storage)) delete storage[key];

  api.url = "https://api.example.test";
  api.version = "2.6.3";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  (
    globalThis as {
      chrome?: unknown;
    }
  ).chrome = {
    runtime: {
      getManifest: () => ({ version: api.version })
    },
    storage: {
      local: {
        get: async (key: string) => ({ [key]: storage[key] }),
        set: async (values: Record<string, unknown>) => {
          Object.assign(storage, structuredClone(values));
        }
      }
    }
  };
});

describe("extension block service", () => {
  it("stores a blocked answer and sends only version and store", async () => {
    fetchMock.mockResolvedValue(
      answer({
        blocked: true,
        message: {
          en: "Update now",
          fr: "Mettez a jour"
        }
      })
    );
    const { refreshExtensionBlock } = await loadService();

    const state = await refreshExtensionBlock();

    expect(state).toMatchObject({
      blocked: true,
      message: {
        en: "Update now",
        fr: "Mettez a jour"
      },
      version: "2.6.3"
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.example.test/extension/blocks?version=2.6.3&store=chrome");
    expect(init).toMatchObject({
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      redirect: "error"
    });
  });

  it("clears a known block when the API answers not blocked", async () => {
    const { refreshExtensionBlock } = await loadService();
    fetchMock.mockResolvedValueOnce(
      answer({
        blocked: true,
        message: { en: "Update now" }
      })
    );
    await refreshExtensionBlock();
    fetchMock.mockResolvedValueOnce(
      answer({
        blocked: false,
        message: null
      })
    );

    expect(await refreshExtensionBlock()).toMatchObject({
      blocked: false,
      message: null
    });
  });

  it("keeps the previous state when offline or the answer is invalid", async () => {
    const { refreshExtensionBlock } = await loadService();
    fetchMock.mockResolvedValueOnce(
      answer({
        blocked: true,
        message: { en: "Update now" }
      })
    );
    await refreshExtensionBlock();
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect((await refreshExtensionBlock()).blocked).toBe(true);
    fetchMock.mockResolvedValueOnce(answer({ nope: 1 }));
    expect((await refreshExtensionBlock()).blocked).toBe(true);
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 500 }));
    expect((await refreshExtensionBlock()).blocked).toBe(true);
  });

  it("never blocks when the first check fails", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    const { refreshExtensionBlock } = await loadService();

    expect((await refreshExtensionBlock()).blocked).toBe(false);
  });

  it("resets when the version or the API base URL changes", async () => {
    const { refreshExtensionBlock, getExtensionBlockSnapshot } = await loadService();
    fetchMock.mockResolvedValueOnce(
      answer({
        blocked: true,
        message: { en: "Update now" }
      })
    );
    await refreshExtensionBlock();

    api.version = "2.6.4";
    expect((await getExtensionBlockSnapshot()).blocked).toBe(false);
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect((await refreshExtensionBlock()).blocked).toBe(false);

    api.version = "2.6.3";
    fetchMock.mockResolvedValueOnce(
      answer({
        blocked: true,
        message: { en: "Update now" }
      })
    );
    await refreshExtensionBlock();
    api.url = "https://other.example.test";
    expect((await getExtensionBlockSnapshot()).blocked).toBe(false);
  });

  it("rejects a non-https endpoint without fetching", async () => {
    api.url = "http://api.example.test";
    const { refreshExtensionBlock } = await loadService();

    expect((await refreshExtensionBlock()).blocked).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("allows http on localhost", async () => {
    api.url = "http://localhost:3001";
    fetchMock.mockResolvedValue(
      answer({
        blocked: false,
        message: null
      })
    );
    const { refreshExtensionBlock } = await loadService();
    await refreshExtensionBlock();

    expect(fetchMock).toHaveBeenCalledOnce();
  });
});