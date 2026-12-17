import { afterEach, describe, expect, it, vi } from "vitest";

describe("registerContextMenu", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("serializes concurrent registrations before creating stable menu ids", async () => {
    let markUpdated = () => {};
    const updated = new Promise<void>((resolve) => {
      markUpdated = resolve;
    });
    const removeAllCallbacks: Array<() => void> = [];
    const create = vi.fn((_properties: chrome.contextMenus.CreateProperties, callback?: () => void) => callback?.());
    const chromeMock = {
      runtime: { lastError: undefined },
      i18n: { getMessage: vi.fn(() => "") },
      contextMenus: {
        removeAll: vi.fn((callback: () => void) => removeAllCallbacks.push(callback)),
        create,
        update: vi.fn(() => markUpdated()),
        onClicked: { addListener: vi.fn() }
      },
      storage: {
        onChanged: { addListener: vi.fn() },
        local: {
          get: vi.fn(async () => ({})),
          set: vi.fn(async () => undefined)
        },
        session: {
          get: vi.fn(async () => ({})),
          set: vi.fn(async () => undefined)
        }
      }
    };
    vi.stubGlobal("chrome", chromeMock);

    const { registerContextMenu } = await import("@/background/services/context-menu");
    registerContextMenu();
    registerContextMenu();

    expect(chromeMock.contextMenus.removeAll).toHaveBeenCalledTimes(1);
    expect(create).not.toHaveBeenCalled();

    removeAllCallbacks[0]?.();
    await updated;

    expect(chromeMock.contextMenus.onClicked.addListener).toHaveBeenCalledOnce();
    expect(chromeMock.contextMenus.update).toHaveBeenCalledWith("nowly-mute-tab", expect.objectContaining({ enabled: false }));

    expect(create).toHaveBeenCalledTimes(3);
    expect(create.mock.calls.map(([properties]) => properties.id).sort()).toEqual(["nowly-create-presence", "nowly-mute-tab", "nowly-page-presence"]);
  });
});