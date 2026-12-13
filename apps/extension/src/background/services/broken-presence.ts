import { shouldHoldDiscord } from "@/background/managers/activity-manager";
import { getTabPresence, isTabMuted } from "@/background/services/background-context";
import { resolveFocusedTab } from "@/background/services/focused-tab";
import { legalDocumentsPending } from "@/background/services/legal-documents";
import { getPresences } from "@/background/storage/presences.store";
import { getSilence, setSilence } from "@/background/storage/silence.store";
import { isCreatorPresence } from "@/shared/creator/creator-presence";
import { nextSilence, silenceKey } from "@/shared/presence-silence";
import { urlMatchesPresence } from "@/shared/url-patterns";

export const SILENCE_ALARM = "silent-presence";
export const SILENCE_PERIOD_MINUTES = 1;

const scriptsAllowed = async (): Promise<boolean> => {
  try {
    await chrome.userScripts.getScripts();
    return true;
  } catch {
    return false;
  }
};

const silentKey = async (): Promise<string | null> => {
  const tab = await resolveFocusedTab();

  const url = tab?.url;

  if (tab?.id == null || !url || tab.status !== "complete") return null;

  const match = Object.entries(await getPresences()).find(([, presence]) => urlMatchesPresence(url, presence.metadata.url));

  if (!match) return null;

  const [slug, presence] = match;

  if (!presence.enabled || isCreatorPresence(presence)) return null;
  if ((await getTabPresence(tab.id)) || (await isTabMuted(tab.id))) return null;
  if ((await shouldHoldDiscord(presence)) || (await legalDocumentsPending())) return null;
  if (!(await scriptsAllowed())) return null;

  return silenceKey(tab.id, slug);
};

export const countSilentMinute = async (): Promise<void> => {
  const [previous, key] = await Promise.all([
    getSilence(),
    silentKey()
  ]);

  if (previous || key) await setSilence(nextSilence(previous, key));
};