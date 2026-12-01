import { NOWLY_DISCORD_APP_ID } from "@nowly/shared/discord-app";
import { CDN_BASE_URL } from "@/shared/constants";
import type { PresencePayload } from "@/shared/types";

const SHARED_ICONS = ["play", "pause", "search"];
const NOWLY_ASSETS = ["play", "pause"];

const iconUrl = (value: string | undefined, appId: string): string | undefined => {
  if (!value || !SHARED_ICONS.includes(value)) return value;
  if (appId === NOWLY_DISCORD_APP_ID && NOWLY_ASSETS.includes(value)) return value;

  return `${CDN_BASE_URL.replace(/\/+$/, "")}/activity/${value}.png`;
};

export const withSharedIcons = (presence: PresencePayload, appId: string): PresencePayload => {
  const largeImage = iconUrl(presence.largeImage, appId);
  const smallImage = iconUrl(presence.smallImage, appId);

  if (largeImage === presence.largeImage && smallImage === presence.smallImage) return presence;

  return { ...presence, ...(largeImage ? { largeImage } : {}), ...(smallImage ? { smallImage } : {}) };
};