import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "@messages/en.json";
import { LiveActivitySection } from "./live-activity-section";

const extensionState = vi.fn();
const discordIpcIssueOf = vi.fn();

vi.mock("@/hooks/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: keyof typeof en) => en[key]
  })
}));
vi.mock("@/hooks/navigation-provider", () => ({
  useNav: () => ({ push: vi.fn() })
}));
vi.mock("@/hooks/extension-state-provider", () => ({
  useExtensionState: () => extensionState()
}));
vi.mock("@/lib/messages", () => ({ sendMessage: vi.fn() }));
vi.mock("@/shared/discord-ipc-prompt", () => ({
  discordIpcIssueOf: (native: unknown) => discordIpcIssueOf(native)
}));

const stateWith = (
  native: {
    connected: boolean;
    discordConnected?: boolean;
    status: string;
  },
  presencePaused = false
) => ({
  state: {
    activity: undefined,
    presences: {},
    native,
    customActivities: {
      items: [{ id: "custom" }]
    },
    settings: { presencePaused }
  },
  updateSettings: vi.fn(),
  refresh: {}
});

const connected = {
  connected: true,
  discordConnected: true,
  status: "discord connected"
};

const section = () => renderToStaticMarkup(<LiveActivitySection hasPresences />);

describe("LiveActivitySection without a live activity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    discordIpcIssueOf.mockReturnValue({ active: false });
  });

  it("renders nothing when everything is connected", () => {
    extensionState.mockReturnValue(stateWith(connected));
    expect(section()).toBe("");
  });

  it("keeps the app download card when the host is missing", () => {
    extensionState.mockReturnValue(
      stateWith({
        connected: false,
        status: "idle"
      })
    );
    expect(section()).toContain(en["action.downloadApp"]);
  });

  it("keeps the resume card while sharing is paused", () => {
    extensionState.mockReturnValue(stateWith(connected, true));
    expect(section()).toContain(en["activity.pausedTitle"]);
  });

  it("keeps the Discord IPC alert", () => {
    extensionState.mockReturnValue(stateWith(connected));
    discordIpcIssueOf.mockReturnValue({ active: true });
    expect(section()).toContain(en["discordIpc.alertDescription"]);
  });
});