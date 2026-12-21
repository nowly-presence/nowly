import { getTabPresencesSnapshot } from "@/background/services/background-context";
import { getNativeStatus } from "@/background/services/native";
import { getAnalyticsConsent } from "@/background/storage/device.store";
import { getCurrentActivity, getPresences } from "@/background/storage/presences.store";
import { getStoredRecap, updateStoredRecap } from "@/background/storage/recap.store";
import { getSettings } from "@/background/storage/settings.store";
import { broadcastSlugs } from "@/shared/broadcast";
import { addRecapMinute, isRecapCounting, recapYearAt, summarizeRecap, type RecapState } from "@/shared/recap";

export const RECAP_ALARM = "recap-tick";
export const RECAP_PERIOD_MINUTES = 1;

export const countRecapMinute = async (now = new Date()): Promise<void> => {
  if (!isRecapCounting(now)) return;

  const native = getNativeStatus();

  if (!native.connected || !native.discordConnected) return;
  if ((await getSettings()).presencePaused || !(await getAnalyticsConsent())) return;

  const [current, tabs, presences] = await Promise.all([
    getCurrentActivity(),
    getTabPresencesSnapshot(),
    getPresences()
  ]);

  const open = new Set(tabs.map((tab) => tab.slug));
  const services = [...new Set(broadcastSlugs(current))].flatMap((slug) => {
    const presence = presences[slug];
    return presence && open.has(slug)
      ? [
          {
            slug,
            name: presence.metadata.name,
            color: presence.metadata.color
          }
        ]
      : [];
  });

  if (services.length === 0) return;

  await updateStoredRecap((recap) => ({
    ...recap,
    data: addRecapMinute(recap.data, now, services)
  }));
};

export const getRecapState = async (now = new Date()): Promise<RecapState> => {
  const year = recapYearAt(now);
  const [stored, enabled] = await Promise.all([
    getStoredRecap(),
    getAnalyticsConsent()
  ]);

  return {
    year,
    enabled,
    seen: year !== null && stored.seenYear === year,
    summary: year === null ? null : summarizeRecap(stored.data, year)
  };
};

export const markRecapSeen = async (now = new Date()): Promise<void> => {
  const year = recapYearAt(now);

  if (year === null) return;

  await updateStoredRecap((recap) => ({
    ...recap,
    seenYear: year
  }));
};