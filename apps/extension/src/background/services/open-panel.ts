import { getCachedPanelMode } from "@/background/services/panel-mode";
import { openPopupFrame } from "@/background/services/popup-frame";

type ChromeWithSidebarAction = typeof chrome & {
  sidebarAction?: {
    open(): Promise<void>;
  };
};

const openForWindow = (sidePanel: typeof chrome.sidePanel, windowId: number, tab?: chrome.tabs.Tab): void => {
  void sidePanel.open({ windowId }).catch(() => openPopupFrame(tab));
};

export const openNowlyPanel = (tab?: chrome.tabs.Tab): void => {
  if (import.meta.env.BROWSER === "firefox") {
    void (chrome as ChromeWithSidebarAction).sidebarAction?.open()?.catch(() => {});
    return;
  }

  const sidePanel = chrome.sidePanel;

  if (!sidePanel || getCachedPanelMode() === "popup") {
    void openPopupFrame(tab);
    return;
  }

  if (typeof tab?.windowId === "number") {
    openForWindow(sidePanel, tab.windowId, tab);
    return;
  }

  if (typeof tab?.id === "number") {
    void sidePanel.open({ tabId: tab.id }).catch(() => openPopupFrame(tab));
    return;
  }

  chrome.windows.getLastFocused(
    {
      windowTypes: ["normal"]
    },
    (win) => {
      if (chrome.runtime.lastError) return;

      if (typeof win?.id === "number") openForWindow(sidePanel, win.id);
    }
  );
};