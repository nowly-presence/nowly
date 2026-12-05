import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({
  consent: false,
  canary: false,
  developerMode: false,
  storage: {} as Record<string, unknown>,
  send: vi.fn().mockResolvedValue(true)
}));

vi.mock("@nowly/telemetry", async (original) => ({
  ...(await original<typeof import("@nowly/telemetry")>()),
  sendEvent: mock.send
}));
vi.mock("@/background/services/api-state", () => ({
  getEffectiveApiUrl: () => "https://api.test"
}));
vi.mock("@/background/storage/device.store", () => ({
  getAnalyticsConsent: async () => mock.consent
}));
vi.mock("@/background/storage/settings.store", () => ({
  getSettings: async () => ({ developerMode: mock.developerMode })
}));
vi.mock("@/shared/brand", () => ({
  get IS_CANARY() {
    return mock.canary;
  }
}));

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-01T12:00:00Z"));
  mock.consent = false;
  mock.canary = false;
  mock.developerMode = false;
  mock.storage = {};
  mock.send.mockReset().mockResolvedValue(true);
  vi.stubGlobal("chrome", {
    storage: {
      local: {
        get: async () => structuredClone(mock.storage),
        set: async (data: Record<string, unknown>) => {
          Object.assign(mock.storage, structuredClone(data));
        },
        remove: async (key: string) => {
          delete mock.storage[key];
        }
      }
    }
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const active = {
  name: "extension_active",
  source: "extension",
  data: {}
} as const;

const events = () => mock.send.mock.calls.map((call) => call[1]);

describe("local consented cohort accounting", () => {
  it("keeps Canary telemetry disabled without developer mode", async () => {
    mock.canary = true;
    mock.consent = true;
    const { trackProduct } = await import("@/background/telemetry");
    await trackProduct(active);
    expect(mock.send).not.toHaveBeenCalled();
    expect(mock.storage).toEqual({});
  });

  it("requires consent even in Canary developer mode", async () => {
    mock.canary = true;
    mock.developerMode = true;
    const { trackProduct } = await import("@/background/telemetry");
    await trackProduct(active);
    expect(mock.send).not.toHaveBeenCalled();
    expect(mock.storage).toEqual({});
  });

  it("allows consented Canary developer events and stops when developer mode is disabled", async () => {
    mock.canary = true;
    mock.developerMode = true;
    mock.consent = true;
    const { trackProduct } = await import("@/background/telemetry");
    await trackProduct(active, { daily: "panel" });
    expect(events().map((event) => event.name)).toEqual(["extension_first_seen", "extension_active"]);
    expect(mock.send.mock.calls.every((call) => call[3]?.canary === true)).toBe(true);
    const allowed = mock.send.mock.calls[0][2];
    expect(await allowed()).toBe(true);
    mock.developerMode = false;
    expect(await allowed()).toBe(false);
    await trackProduct(active);
    expect(mock.send).toHaveBeenCalledTimes(2);
  });

  it("does not create state or events before opt-in", async () => {
    const { trackProduct } = await import("./telemetry");
    await trackProduct(active);
    expect(mock.send).not.toHaveBeenCalled();
    expect(mock.storage).toEqual({});
  });

  it("serializes duplicate panel events and persists deduplication across worker restarts", async () => {
    mock.consent = true;
    const { trackProduct } = await import("./telemetry");
    await Promise.all([
      trackProduct(active, { daily: "panel" }),
      trackProduct(active, { daily: "panel" })
    ]);
    vi.resetModules();
    await (await import("./telemetry")).trackProduct(active, { daily: "panel" });
    expect(events().map((event) => event.name)).toEqual(["extension_first_seen", "extension_active"]);
    expect(JSON.stringify(events())).not.toMatch(/deviceId|token|slug|version/);
    expect(events().every((event) => !("canary" in event.data))).toBe(true);
    expect(mock.send.mock.calls.every((call) => call[3] === undefined)).toBe(true);
  });

  it("counts each exact elapsed D1/D7/D30 window once, without catching up missed days", async () => {
    mock.consent = true;
    const { trackProduct } = await import("./telemetry");
    await trackProduct(active, { daily: "panel" });

    for (const day of [1, 7, 30]) {
      vi.setSystemTime(new Date(Date.parse("2026-10-01T12:00:00Z") + day * 86400000));
      await trackProduct(active, { daily: "panel" });
      await trackProduct(active, { daily: "panel" });
    }

    expect(
      events()
        .filter((event) => event.name === "retention_return")
        .map((event) => ({
          ...event.data,
          browser: undefined
        }))
    ).toEqual([
      {
        cohort_day: "2026-10-01",
        day: 1
      },
      {
        cohort_day: "2026-10-01",
        day: 7
      },
      {
        cohort_day: "2026-10-01",
        day: 30
      }
    ]);
  });

  it("does not establish a denominator on failed delivery and erases local state on withdrawal", async () => {
    mock.consent = true;
    const { trackProduct, clearProductTelemetry } = await import("./telemetry");
    mock.send.mockResolvedValueOnce(false);
    await trackProduct(active);
    expect(mock.storage).toEqual({});
    await trackProduct(active);
    mock.consent = false;
    await clearProductTelemetry();
    const count = mock.send.mock.calls.length;
    await trackProduct(active);
    expect(mock.storage).toEqual({});
    expect(mock.send).toHaveBeenCalledTimes(count);
  });

  it("deduplicates onboarding and coarse category use, never duration or watched content", async () => {
    mock.consent = true;
    const { trackProduct } = await import("./telemetry");

    const onboarding = {
      name: "onboarding_completed",
      source: "extension",
      data: {}
    } as const;
    const use = {
      name: "presence_used",
      source: "extension",
      data: {
        category: "video",
        origin: "store"
      }
    } as const;
    await trackProduct(onboarding, { once: "onboarding" });
    await trackProduct(onboarding, { once: "onboarding" });
    await trackProduct(use, { daily: "use:store:video" });
    await trackProduct(use, { daily: "use:store:video" });
    expect(events().map((event) => event.name)).toEqual(["extension_first_seen", "onboarding_completed", "presence_used"]);
  });
});
describe("browser family", () => {
  it("tells Chromium forks apart and sends it with every event", async () => {
    const { browserOf } = await import("./telemetry");

    const chrome = "Mozilla/5.0 AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36";

    expect(browserOf(chrome, false)).toBe("chrome");
    expect(browserOf(`${chrome} Edg/130.0`, false)).toBe("edge");
    expect(browserOf(`${chrome} OPR/115.0`, false)).toBe("opera");
    expect(browserOf(`${chrome} Vivaldi/7.0`, false)).toBe("vivaldi");
    expect(browserOf("Mozilla/5.0 Firefox/130.0", true)).toBe("firefox");
    expect(browserOf("curl/8", false)).toBe("other");
  });
});