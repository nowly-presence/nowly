import type { CreatorSeed } from "@/shared/creator/creator-seed";
import type { AppView, PersistedAppView } from "@/shared/types";

export const SIDEPANEL_VIEW_KEY = "sidepanelActiveView";
export const SIDEPANEL_NAV_KEY = "sidepanelPendingNav";

export type SidepanelPendingNav = {
  at: number;
  query?: string;
  slug?: string;
  reportId?: string;
  draftId?: string;
  seed?: CreatorSeed;
  view: PersistedAppView;
};

export const isPersistedAppView = (value: unknown): value is PersistedAppView =>
  value === "activity" ||
  value === "store" ||
  value === "custom" ||
  value === "creator" ||
  value === "announcements" ||
  value === "settings" ||
  value === "advent";

export const isSidepanelPendingNav = (value: unknown): value is SidepanelPendingNav => {
  if (!value || typeof value !== "object") return false;

  const nav = value as SidepanelPendingNav;
  return isPersistedAppView(nav.view) && typeof nav.at === "number";
};

export const loadPersistedAppView = async (): Promise<PersistedAppView> => {
  const result = await chrome.storage.local.get(SIDEPANEL_VIEW_KEY);
  return isPersistedAppView(result[SIDEPANEL_VIEW_KEY]) ? result[SIDEPANEL_VIEW_KEY] : "activity";
};

export const persistAppView = (view: AppView): void => {
  if (!isPersistedAppView(view)) return;

  void chrome.storage.local.set({ [SIDEPANEL_VIEW_KEY]: view });
};

export const setPendingSidepanelNav = (nav: Omit<SidepanelPendingNav, "at">): Promise<void> =>
  chrome.storage.local.set({
    [SIDEPANEL_NAV_KEY]: {
      ...nav,
      at: Date.now()
    } satisfies SidepanelPendingNav,
    [SIDEPANEL_VIEW_KEY]: nav.view
  });

export const loadPendingSidepanelNav = async (): Promise<SidepanelPendingNav | null> => {
  const result = await chrome.storage.local.get(SIDEPANEL_NAV_KEY);
  return isSidepanelPendingNav(result[SIDEPANEL_NAV_KEY]) ? result[SIDEPANEL_NAV_KEY] : null;
};

export const clearPendingSidepanelNav = (): Promise<void> => chrome.storage.local.remove(SIDEPANEL_NAV_KEY);