import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/background/services/api-state", () => ({
  getEffectiveApiUrl: () => "https://api.example.test"
}));

const fetchMock = vi.fn(async () => new Response("{}"));

beforeEach(() => {
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("chrome", {
    runtime: {
      getManifest: () => ({ version: "2.6.3" })
    }
  });
});

describe("installVersionHeader", () => {
  it("adds the version to API requests and keeps the other headers", async () => {
    const { installVersionHeader } = await import("@/background/services/version-header");
    installVersionHeader();
    await fetch("https://api.example.test/cosmetics/locker", {
      headers: { Authorization: "Bearer x" }
    });

    const sent = new Headers((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].headers);
    expect(sent.get("X-Nowly-Version")).toBe("2.6.3");
    expect(sent.get("Authorization")).toBe("Bearer x");
  });

  it("leaves other hosts untouched", async () => {
    const { installVersionHeader } = await import("@/background/services/version-header");
    installVersionHeader();
    await fetch("https://cdn.nowly.me/cosmetics/a.json");

    expect((fetchMock.mock.calls[0] as unknown as [string, RequestInit?])[1]).toBeUndefined();
  });
});