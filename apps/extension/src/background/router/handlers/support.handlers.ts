import type { Handler } from "@/background/router/router";
import { checkDiscordMember } from "@/background/services/discord-community";
import { recordUsageDay, snoozeSupportPrompt } from "@/background/storage/support.store";

export const handleRecordUsageDay: Handler<"RECORD_USAGE_DAY"> = async () => {
  await recordUsageDay();
  return {
    ok: true
  };
};

export const handleSnoozeSupportPrompt: Handler<"SNOOZE_SUPPORT_PROMPT"> = ({ action }) => snoozeSupportPrompt(action);

export const handleCheckDiscordMember: Handler<"CHECK_DISCORD_MEMBER"> = async ({ discordId }) => ({ member: await checkDiscordMember(discordId) });