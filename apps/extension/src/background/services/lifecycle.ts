import { PACKAGE_STARTS_KEY } from "@/lib/cosmetics/crash-guard";
import { pruneStaleTabPresences } from "@/background/managers/tab-presence-pruning";
import { broadcastActiveTab, handleClearActivity, handleRemovedTab } from "@/background/managers/activity-manager";
import { drainInstallQueue, installBundledPresences } from "@/background/managers/presence-manager";
import { trackProduct } from "@/background/telemetry";
import { trackEquipChange } from "@/background/services/cosmetic-telemetry";
import { addRuntimeLog } from "@/background/runtime-logs";
import { refreshPresenceLanguage, syncPresenceScripts } from "@/background/runtime/presence-scripts";
import { runAccountSync } from "@/background/services/account-sync";
import { refreshAnnouncements } from "@/background/services/announcements";
import { refreshExtensionBlock } from "@/background/services/extension-blocks";
import { refreshFeatureFlags } from "@/background/services/feature-flags";
import { initializeCustomApiUrl } from "@/background/services/api-state";
import { setFocusedTabId } from "@/background/services/background-context";
import { refreshCustomActivityDetection } from "@/background/services/custom-activity-detection";
import { registerContextMenu } from "@/background/services/context-menu";
import { syncDeviceState, syncUninstallUrl } from "@/background/services/device-sync";
import { resolveFocusedTab } from "@/background/services/focused-tab";
import { connectNative, hydrateNativeAccount, onNativeResponse } from "@/background/services/native";
import { onMultiActivitySupport } from "@/background/services/host-capabilities";
import { getPresences, setDebug } from "@/background/storage/presences.store";
import { IS_CANARY } from "@/shared/brand";
import { WEB_BASE_URL } from "@/shared/constants";
import { LOCALE_PREFERENCE_KEY } from "@/shared/locales";
import { isFirefoxMobile } from "@/shared/platform";
import type { InstalledPresences } from "@/shared/types";
import { checkLegalDocuments } from "@/background/services/legal-documents";
import { followCreatorDrafts, registerCreatorPresenceFollow } from "@/background/managers/creator-presence";

type ChromeWithSidePanel = typeof chrome & {
  sidePanel?: {
    setPanelBehavior(options: { openPanelOnActionClick: boolean }): Promise<void>;
  };
};

type ChromeWithSidebarAction = typeof chrome & {
  sidebarAction?: {
    toggle(): void;
  };
};

const SIDEPANEL_PAGE = "sidepanel/index.html";

const registerSidebarToggle = (): void => {
  if (import.meta.env.BROWSER !== "firefox") return;

  if (isFirefoxMobile()) {
    void chrome.action.setPopup({ popup: SIDEPANEL_PAGE }).catch(() => {});

    return;
  }

  chrome.action.onClicked.addListener(() => {
    (chrome as ChromeWithSidebarAction).sidebarAction?.toggle();
  });
};

const enableSidePanelAction = (): void => {
  if (import.meta.env.BROWSER === "firefox") return;

  const sidePanel = (chrome as ChromeWithSidePanel).sidePanel;

  if (!sidePanel) return;

  void sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
};

type HeartbeatLogState = {
  connected: boolean;
  status: string;
  version?: string;
  code?: string;
};

export const hasHeartbeatLogChanged = (previous: HeartbeatLogState | undefined, current: HeartbeatLogState): boolean =>
  !previous ||
  previous.connected !== current.connected ||
  previous.status !== current.status ||
  previous.version !== current.version ||
  previous.code !== current.code;

let lastHeartbeatLogState: HeartbeatLogState | undefined;

const registerNativeResponseHandler = (): void => {
  onMultiActivitySupport(() => void broadcastActiveTab().catch(() => {}));
  onNativeResponse((message) => {
    if (message.type === "ERROR") {
      addRuntimeLog("error", "native", "native error", {
        code: message.code,
        reason: message.error
      });

      void setDebug({
        stage: "native-error",
        message: message.error,
        updatedAt: Date.now()
      });
      return;
    }

    if (message.type === "CONNECTED") {
      addRuntimeLog("success", "native", "native connected", { nativeVersion: message.version });
      void trackProduct(
        {
          name: "native_connected",
          source: "extension",
          data: {}
        },
        { daily: "native" }
      );
    }

    if (message.type === "PONG") {
      const heartbeatState: HeartbeatLogState = {
        connected: message.connected,
        status: message.status,
        version: message.version,
        code: message.code
      };

      if (hasHeartbeatLogChanged(lastHeartbeatLogState, heartbeatState)) {
        addRuntimeLog(message.code ? "error" : message.connected ? "success" : "warn", "native", "native heartbeat", {
          code: message.code,
          connected: message.connected,
          status: message.status,
          nativeVersion: message.version
        });
        lastHeartbeatLogState = heartbeatState;
      }
    }

    if (message.type === "OK") {
      void setDebug({
        stage: "native",
        message: "discord activity accepted",
        updatedAt: Date.now()
      });
    }
  });
};

const openChangelogOnUpdate = (details: chrome.runtime.InstalledDetails): void => {
  if (details.reason !== "update") return;
  if (IS_CANARY) return;

  const version = chrome.runtime.getManifest().version;
  const webBaseUrl = WEB_BASE_URL.replace(/\/$/, "");
  void chrome.tabs.create({ url: `${webBaseUrl}/changelog/${version}` });
};

const detectFocusedTab = async (): Promise<void> => {
  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true
  });
  if (tab?.id != null) setFocusedTabId(tab.id);
};

let bootPromise: Promise<InstalledPresences> | null = null;

const runBootBackground = async (options: {
  syncScripts?: boolean;
}): Promise<InstalledPresences> => {
  await detectFocusedTab();
  await handleClearActivity();
  await hydrateNativeAccount();
  connectNative();
  await initializeCustomApiUrl();
  void refreshAnnouncements().catch(() => {});
  void refreshExtensionBlock().catch(() => {});
  void refreshFeatureFlags().catch(() => {});
  await syncUninstallUrl();
  await installBundledPresences();
  await followCreatorDrafts().catch(() => {});
  const presences = await getPresences();
  await syncDeviceState();
  void drainInstallQueue();
  if (options.syncScripts !== false) await syncPresenceScripts(presences);
  void runAccountSync("full");
  return presences;
};

const bootBackground = (options: {
  syncScripts?: boolean;
} = {}): Promise<InstalledPresences> => {
  bootPromise ??= runBootBackground(options);
  return bootPromise;
};

export const registerLifecycleHandlers = (): void => {
  void chrome.alarms.create("legal-documents-check", { periodInMinutes: 60 });
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === "legal-documents-check") void checkLegalDocuments()
      .then(() => broadcastActiveTab())
      .catch(() => {});
  });
  registerNativeResponseHandler();
  registerSidebarToggle();

  chrome.runtime.onStartup.addListener(async () => {
    enableSidePanelAction();
    registerContextMenu();
    await bootBackground();
  });

  chrome.runtime.onInstalled.addListener(async (details) => {
    await chrome.storage.local.remove(PACKAGE_STARTS_KEY);
    enableSidePanelAction();
    registerContextMenu();
    const presences = await bootBackground({ syncScripts: false });
    openChangelogOnUpdate(details);
    await syncPresenceScripts(presences);
  });

  if (import.meta.env.BROWSER === "firefox") {
    chrome.permissions.onAdded.addListener((permissions) => {
      if (!permissions.permissions?.includes("userScripts")) return;

      void getPresences().then((presences) => syncPresenceScripts(presences));
    });
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;

    if (LOCALE_PREFERENCE_KEY in changes) void refreshPresenceLanguage();
    trackEquipChange(changes);
  });

  registerCreatorPresenceFollow();

  chrome.tabs.onRemoved.addListener(handleRemovedTab);

  chrome.tabs.onReplaced.addListener((_addedTabId, removedTabId) => {
    void handleRemovedTab(removedTabId);
  });

  chrome.tabs.onActivated.addListener(() => {
    void resolveFocusedTab().then(() => broadcastActiveTab());
  });

  chrome.tabs.onUpdated.addListener((_tabId, changeInfo) => {
    if (changeInfo.url) void pruneStaleTabPresences();

    if (!changeInfo.url && changeInfo.status !== "complete") return;

    void refreshCustomActivityDetection().then((changed) => (changed ? broadcastActiveTab() : undefined));
  });

  chrome.windows.onFocusChanged.addListener((windowId) => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) return;

    chrome.tabs.query(
      {
        active: true,
        windowId
      },
      (tabs) => {
        const tabId = tabs[0]?.id;

        if (tabId == null) return;

        setFocusedTabId(tabId);
        void broadcastActiveTab();
      }
    );
  });
};

export const initializeBackground = (): void => {
  void checkLegalDocuments()
    .then(() => broadcastActiveTab())
    .catch(() => {});
  enableSidePanelAction();
  registerContextMenu();
  void bootBackground();
};