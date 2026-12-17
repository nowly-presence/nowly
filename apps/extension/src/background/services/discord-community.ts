import { getEffectiveApiUrl } from "@/background/services/api-state";
import { getActiveDeviceId, syncDeviceState } from "@/background/services/device-sync";
import { getDeviceToken } from "@/background/storage/device.store";

export const checkDiscordMember = async (discordId: string): Promise<boolean | null> => {
  let token = await getDeviceToken();

  if (!token) {
    await syncDeviceState();
    token = await getDeviceToken();
  }

  if (!token) return null;

  const deviceId = await getActiveDeviceId();

  const response = await fetch(`${getEffectiveApiUrl()}/devices/${encodeURIComponent(deviceId)}/discord-member/${encodeURIComponent(discordId)}`, {
    headers: { "X-Device-Token": token }
  }).catch(() => null);

  if (!response?.ok) return null;

  const body = (await response.json().catch(() => null)) as {
    member?: unknown;
  } | null;
  return typeof body?.member === "boolean" ? body.member : null;
};