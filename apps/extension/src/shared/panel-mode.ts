import type { ExtensionSettings, PanelMode } from "@/shared/types";

const isFirefox = (): boolean => import.meta.env.BROWSER === "firefox";

export const canChoosePanelMode = (): boolean => !isFirefox() && typeof chrome.sidePanel?.open === "function";

export const resolvePanelMode = (settings: Pick<ExtensionSettings, "panelMode">): PanelMode => {
  if (isFirefox()) return "panel";

  return canChoosePanelMode() && settings.panelMode !== "popup" ? "panel" : "popup";
};