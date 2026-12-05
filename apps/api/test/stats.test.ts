import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({
  UMAMI_URL: "https://stats.test",
  UMAMI_API_KEY: "key" as string | undefined
}));

vi.mock("@nowly/env/server", () => ({ serverEnv: env }));

const fetcher = vi.fn();

beforeEach(() => {
  env.UMAMI_API_KEY = "key";
  fetcher.mockReset();
  vi.stubGlobal("fetch", fetcher);
});
afterEach(() => vi.unstubAllGlobals());

const answer = (body: unknown, status = 200) => fetcher.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

describe("stats proxy", () => {
  it("reads totals with the bearer key on the right website", async () => {
    const { eventTotals } = await import("@/features/stats/stats.service");
    answer([
      {
        name: "presence_used",
        pageviews: "42"
      }
    ]);

    expect(await eventTotals("extension", 7)).toEqual([
      {
        name: "presence_used",
        total: 42
      }
    ]);

    const [url, init] = fetcher.mock.calls[0];
    expect(String(url)).toContain("/api/websites/55bb24f3-93b3-4738-a1f7-7c214027c7e6/metrics/expanded");
    expect(String(url)).toContain("type=event");
    expect(init.headers.Authorization).toBe("Bearer key");
  });

  it("keeps one event from the daily series", async () => {
    const { eventSeries } = await import("@/features/stats/stats.service");
    answer([
      {
        x: "a",
        t: "2026-12-01T00:00:00Z",
        y: 1
      },
      {
        x: "b",
        t: "2026-12-01T00:00:00Z",
        y: 9
      }
    ]);

    expect(await eventSeries("extension", 7, "b")).toEqual([
      {
        day: "2026-12-01",
        total: 9
      }
    ]);
  });

  it("is unavailable without a key or when Umami fails", async () => {
    const { eventTotals, StatsUnavailableError } = await import("@/features/stats/stats.service");
    env.UMAMI_API_KEY = undefined;
    await expect(eventTotals("web", 7)).rejects.toBeInstanceOf(StatsUnavailableError);
    env.UMAMI_API_KEY = "key";
    answer({}, 500);
    await expect(eventTotals("web", 7)).rejects.toBeInstanceOf(StatsUnavailableError);
  });
});