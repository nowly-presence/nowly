import { syncActiveCustomImages } from "@/background/managers/custom-activity-manager";
import { INSTALL_QUEUE_ALARM } from "@/background/managers/install-queue";
import { drainInstallQueue } from "@/background/managers/presence-manager";
import { sendActiveHeartbeat } from "@/background/services/active-heartbeat";
import { getActiveSlugsSnapshot, hasActiveSlugs } from "@/background/services/background-context";
import { ACCOUNT_SYNC_ALARM, ACCOUNT_SYNC_PERIOD_MINUTES, runAccountSync } from "@/background/services/account-sync";
import { registerCreatorNotificationClicks } from "@/background/services/creator-notifications";
import { syncCreatorDrafts } from "@/background/services/creator-drafts-sync";
import { checkReportUpdates, REPORT_UPDATES_ALARM, REPORT_UPDATES_PERIOD_MINUTES, registerReportNotificationClicks } from "@/background/services/report-notifications";
import { postNative } from "@/background/services/native";
import { refreshAnnouncements } from "@/background/services/announcements";
import { ANNOUNCEMENTS_ALARM } from "@/shared/announcements";
import { refreshExtensionBlock } from "@/background/services/extension-blocks";
import { refreshFeatureFlags } from "@/background/services/feature-flags";
import { EXTENSION_BLOCK_ALARM, EXTENSION_BLOCK_PERIOD_MINUTES } from "@/shared/extension-blocks";
import { refreshCreatorImages } from "@/background/managers/creator-presence";
import { countSilentMinute, SILENCE_ALARM, SILENCE_PERIOD_MINUTES } from "@/background/services/broken-presence";
import { countRecapMinute, RECAP_ALARM, RECAP_PERIOD_MINUTES } from "@/background/services/recap";

const CUSTOM_IMAGES_ALARM = "custom-images-keepalive";
const CUSTOM_IMAGES_PERIOD_MINUTES = 6 * 60;

const ensureAlarm = async (name: string, periodInMinutes: number): Promise<void> => {
  const existing = await chrome.alarms.get(name);
  if (!existing) await chrome.alarms.create(name, { periodInMinutes });
};

export const registerAlarmHandlers = (): void => {
  void ensureAlarm("native-heartbeat", 5);
  void ensureAlarm(ANNOUNCEMENTS_ALARM, 5);
  void ensureAlarm(EXTENSION_BLOCK_ALARM, EXTENSION_BLOCK_PERIOD_MINUTES);
  void ensureAlarm("api-heartbeat", 5);
  void ensureAlarm(CUSTOM_IMAGES_ALARM, CUSTOM_IMAGES_PERIOD_MINUTES);
  void ensureAlarm(ACCOUNT_SYNC_ALARM, ACCOUNT_SYNC_PERIOD_MINUTES);
  void ensureAlarm(REPORT_UPDATES_ALARM, REPORT_UPDATES_PERIOD_MINUTES);
  void ensureAlarm(RECAP_ALARM, RECAP_PERIOD_MINUTES);
  void ensureAlarm(SILENCE_ALARM, SILENCE_PERIOD_MINUTES);
  registerReportNotificationClicks();
  registerCreatorNotificationClicks();

  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === REPORT_UPDATES_ALARM) void checkReportUpdates().catch(() => {});
    if (alarm.name === ANNOUNCEMENTS_ALARM) void refreshAnnouncements().catch(() => {});

    if (alarm.name === EXTENSION_BLOCK_ALARM) {
      void refreshExtensionBlock().catch(() => {});
      void refreshFeatureFlags().catch(() => {});
    }

    if (alarm.name === RECAP_ALARM) void countRecapMinute().catch(() => {});
    if (alarm.name === SILENCE_ALARM) void countSilentMinute().catch(() => {});

    if (alarm.name === "native-heartbeat") postNative({ type: "PING" });

    if (alarm.name === "api-heartbeat") {
      void (async () => {
        if (!(await hasActiveSlugs())) return;

        await sendActiveHeartbeat(await getActiveSlugsSnapshot());
      })();
    }

    if (alarm.name === INSTALL_QUEUE_ALARM) void drainInstallQueue();
    if (alarm.name === CUSTOM_IMAGES_ALARM) void syncActiveCustomImages();
    if (alarm.name === CUSTOM_IMAGES_ALARM) void refreshCreatorImages().catch(() => {});
    if (alarm.name === ACCOUNT_SYNC_ALARM) void runAccountSync("full");
    if (alarm.name === ACCOUNT_SYNC_ALARM) void syncCreatorDrafts();
  });
};