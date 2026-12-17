import { openPopupFrame } from "@/background/services/popup-frame";
import { STORAGE_KEYS } from "@/background/storage/keys";
import { getSettings } from "@/background/storage/settings.store";
import { resolvePanelMode } from "@/shared/panel-mode";
import type { PanelMode } from "@/shared/types";

let current: PanelMode | undefined;

export const getCachedPanelMode = (): PanelMode | undefined => current;

export const applyPanelMode = async (): Promise<void> => {
  if (import.meta.env.BROWSER === "firefox") return;

  current = resolvePanelMode(await getSettings());
  const sidePanel = chrome.sidePanel;

  if (!sidePanel) return;

  const panel = current === "panel";
  await sidePanel.setPanelBehavior({ openPanelOnActionClick: panel }).catch(() => {});
  await sidePanel.setOptions({ enabled: panel }).catch(() => {});
};

export const registerPanelMode = (): void => {
  if (import.meta.env.BROWSER === "firefox") return;

  chrome.action.onClicked.addListener((tab) => void openPopupFrame(tab));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && STORAGE_KEYS.settings in changes) void applyPanelMode();
  });
};