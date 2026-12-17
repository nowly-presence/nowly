import { NOWLY_DISCORD_APP_ID } from "@nowly/shared/discord-app";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NativeResponse } from "@/shared/types/native";

vi.mock("@/background/storage/discord-ipc-issue.store", () => ({
  getDiscordIpcIssue: async () => ({
    active: false,
    prompted: false
  }),
  setDiscordIpcIssue: async () => undefined
}));
vi.mock("@/background/storage/onboarding.store", () => ({
  setOnboarding: vi.fn(),
  getOnboarding: vi.fn(async () => ({ nativeAccount: "" })),
  setNativeSeenConnectedOnce: vi.fn()
}));
vi.mock("@/background/services/host-updates", () => ({
  getHostUpdateVersion: () => undefined,
  refreshHostUpdate: async () => undefined
}));

const APP = "1076862546658738236";

const mockPort = () => {
  const onMessage = vi.fn<(listener: (message: NativeResponse) => Promise<void>) => void>();
  const onDisconnect = vi.fn<(listener: () => void) => void>();
  return {
    onMessage: { addListener: onMessage },
    onDisconnect: { addListener: onDisconnect },
    postMessage: vi.fn(),
    disconnect: vi.fn(),
    receive: (message: NativeResponse) => onMessage.mock.calls[0]?.[0](message),
    drop: () => onDisconnect.mock.calls[0]?.[0]()
  };
};

const load = async () => {
  const port = mockPort();
  vi.stubGlobal("chrome", {
    runtime: {
      connectNative: () => port
    }
  });
  const native = await import("./native");

  const capabilities = await import("./host-capabilities");
  native.connectNative();
  port.postMessage.mockClear();
  return { port, ...native, ...capabilities };
};

describe("activities sent to the host", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it("learns that the host takes several activities, and forgets with the connection", async () => {
    const { port, supportsMultiActivity, onMultiActivitySupport } = await load();

    const gained = vi.fn();
    onMultiActivitySupport(gained);

    await port.receive({
      type: "CONNECTED",
      version: "1.5.0",
      multiActivity: true
    });
    await port.receive({
      type: "CONNECTED",
      version: "1.5.0",
      multiActivity: true
    });

    expect(supportsMultiActivity()).toBe(true);
    expect(gained).toHaveBeenCalledOnce();

    port.drop();
    expect(supportsMultiActivity()).toBe(false);
  });

  it("drops a repeated list and sends a changed one", async () => {
    const { port, postNative } = await load();

    const activity = (appId: string, name: string) => ({
      appId,
      presence: { name }
    });
    const list = [
      activity(APP, "a"),
      activity(NOWLY_DISCORD_APP_ID, "b")
    ];

    postNative({
      type: "SET_ACTIVITIES",
      activities: list
    });
    postNative({
      type: "SET_ACTIVITIES",
      activities: list
    });
    expect(port.postMessage).toHaveBeenCalledTimes(1);

    postNative({
      type: "SET_ACTIVITIES",
      activities: [list[1]]
    });
    postNative({
      type: "SET_ACTIVITIES",
      activities: [activity(APP, "b")]
    });
    expect(port.postMessage).toHaveBeenCalledTimes(3);
  });

  it("points the shared icons to hosted images where an application has no asset for them", async () => {
    const { port, postNative } = await load();

    const hosted = (key: string) => `https://cdn.nowly.me/activity/${key}.png`;

    postNative({
      type: "SET_ACTIVITY",
      presence: {
        name: "a",
        smallImage: "play"
      }
    });
    expect(port.postMessage).toHaveBeenLastCalledWith({
      type: "SET_ACTIVITY",
      presence: {
        name: "a",
        smallImage: "play"
      }
    });

    postNative({
      type: "SET_ACTIVITY",
      presence: {
        name: "a",
        smallImage: "search"
      }
    });
    expect(port.postMessage).toHaveBeenLastCalledWith({
      type: "SET_ACTIVITY",
      presence: {
        name: "a",
        smallImage: hosted("search")
      }
    });

    postNative({
      type: "SET_ACTIVITIES",
      activities: [
        {
          appId: APP,
          presence: {
            name: "a",
            smallImage: "pause",
            largeImage: "https://example.com/a.png"
          }
        },
        {
          appId: NOWLY_DISCORD_APP_ID,
          presence: {
            name: "b",
            smallImage: "pause"
          }
        }
      ]
    });
    expect(port.postMessage).toHaveBeenLastCalledWith({
      type: "SET_ACTIVITIES",
      activities: [
        {
          appId: APP,
          presence: {
            name: "a",
            smallImage: hosted("pause"),
            largeImage: "https://example.com/a.png"
          }
        },
        {
          appId: NOWLY_DISCORD_APP_ID,
          presence: {
            name: "b",
            smallImage: "pause"
          }
        }
      ]
    });
  });
});