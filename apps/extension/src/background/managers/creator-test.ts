import { supportsMultiActivity } from "@/background/services/host-capabilities";
import { checkContent } from "@/background/services/content-rules";
import type { ContentRefusal } from "@nowly/shared/content-rules";
import { isDiscordAppId } from "@nowly/shared/discord-app";
import { broadcastActiveTab, normalizeActivity } from "@/background/managers/activity-manager";
import { mapPresenceData, postNative } from "@/background/services/native";
import { getSettings } from "@/background/storage/settings.store";
import type { PresenceData } from "@/shared/types";

let testing = false;

export type CreatorTestResult = {
  ok: boolean;
  error?: "PAUSED" | "NO_HOST" | ContentRefusal;
};

export const publishCreatorTest = async (activity: PresenceData, content: {
  discordAppId?: string;
  domains: string[];
  updatedSlug?: string;
}): Promise<CreatorTestResult> => {
  const { discordAppId } = content;
  const settings = await getSettings();

  if (settings.presencePaused) return {
    ok: false,
    error: "PAUSED"
  };

  const refused = await checkContent(content);

  if (refused) {
    await stopCreatorTest();
    return {
      ok: false,
      error: refused
    };
  }

  const presence = mapPresenceData(normalizeActivity(activity, activity.name ?? "Nowly"));

  const appId = supportsMultiActivity() && isDiscordAppId(discordAppId) ? discordAppId : null;

  if (!postNative(appId ? { type: "SET_ACTIVITIES", activities: [{ appId, presence }] } : { type: "SET_ACTIVITY", presence })) return {
    ok: false,
    error: "NO_HOST"
  };

  testing = true;
  return {
    ok: true
  };
};

export const stopCreatorTest = async (): Promise<CreatorTestResult> => {
  if (!testing) return {
    ok: true
  };

  testing = false;
  await broadcastActiveTab();
  return {
    ok: true
  };
};