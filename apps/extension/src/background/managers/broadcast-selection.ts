import { NOWLY_DISCORD_APP_ID } from "@nowly/shared/discord-app";
import { getFocusedPresenceHistory, getFocusedTabId, getTabPresencesSnapshot, recordFocusedPresence } from "@/background/services/background-context";
import type { TabPresenceEntry } from "@/background/services/tab-presence";
import type { BroadcastActivity, ExtensionSettings, NativeMessage } from "@/shared/types";

export const MAX_SIMULTANEOUS_ACTIVITIES = 5;

type SnapshotEntry = Awaited<ReturnType<typeof getTabPresencesSnapshot>>[number];

export const appIdOf = (activity: Pick<TabPresenceEntry, "appId">): string => activity.appId ?? NOWLY_DISCORD_APP_ID;

export const pickBroadcastEntry = async (settings: ExtensionSettings, accepts: (entry: SnapshotEntry) => boolean = () => true) => {
  const entries = (await getTabPresencesSnapshot()).filter(accepts);

  if (entries.length === 0) return null;

  const focusedTabId = getFocusedTabId();

  if (entries.some((entry) => entry.tabId === focusedTabId) && focusedTabId != null) await recordFocusedPresence(focusedTabId);

  let candidates = entries;

  if (settings.activitySelectionMode === "priority") {
    const order = settings.activityPriorityOrder ?? [];
    const [top] = [...entries].sort((a, b) => {
      const ai = order.indexOf(a.slug);
      const bi = order.indexOf(b.slug);
      return (ai === -1 ? Infinity : ai) - (bi === -1 ? Infinity : bi);
    });
    candidates = entries.filter((entry) => entry.slug === top.slug);
  }

  const history = await getFocusedPresenceHistory();

  const lastFocused = history.map((tabId) => candidates.find((entry) => entry.tabId === tabId)).find((entry) => entry !== undefined);
  return lastFocused ?? candidates.reduce((latest, entry) => (entry.updatedAt > latest.updatedAt ? entry : latest));
};

export const pickCompanions = async (settings: ExtensionSettings, primaryAppId: string) => {
  const appIds = [...new Set((await getTabPresencesSnapshot()).map(appIdOf))].filter((appId) => appId !== primaryAppId);

  const picked = [];

  for (const appId of appIds) {
    const entry = await pickBroadcastEntry(settings, (candidate) => appIdOf(candidate) === appId);
    if (entry) picked.push(entry);
  }

  const history = await getFocusedPresenceHistory();

  const rank = (tabId: number) => {
    const index = history.indexOf(tabId);
    return index === -1 ? history.length : index;
  };

  return picked.sort((a, b) => rank(a.tabId) - rank(b.tabId) || appIdOf(a).localeCompare(appIdOf(b))).slice(0, MAX_SIMULTANEOUS_ACTIVITIES - 1);
};

export const broadcastMessage = (primary: BroadcastActivity, others: BroadcastActivity[], multiActivityHost: boolean): NativeMessage => {
  if (!multiActivityHost || (others.length === 0 && appIdOf(primary) === NOWLY_DISCORD_APP_ID)) return {
    type: "SET_ACTIVITY",
    presence: primary.presence
  };

  return {
    type: "SET_ACTIVITIES",
    activities: [...others, primary].map((activity) => ({
      appId: appIdOf(activity),
      presence: activity.presence
    }))
  };
};