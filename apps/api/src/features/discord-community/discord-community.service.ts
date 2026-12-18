import { serverEnv } from "@nowly/env/server";

const DISCORD_API = "https://discord.com/api/v10";
const REQUEST_TIMEOUT_MS = 5_000;
const DISCORD_ID_PATTERN = /^\d{5,25}$/;

export const isDiscordId = (value: string): boolean => DISCORD_ID_PATTERN.test(value);

const memberUrl = (discordId: string): string => `${DISCORD_API}/guilds/${serverEnv.DISCORD_GUILD_ID}/members/${discordId}`;

const botHeaders = (token: string): Record<string, string> => ({
  authorization: `Bot ${token}`,
  "content-type": "application/json"
});

export type CommunityStatus = {
  member: boolean | null;
  boosting: boolean;
};

export const communityStatus = async (discordId: string): Promise<CommunityStatus> => {
  const token = serverEnv.DISCORD_BOT_TOKEN;

  if (!token || !isDiscordId(discordId)) return {
    member: null,
    boosting: false
  };

  const response = await fetch(memberUrl(discordId), {
    headers: botHeaders(token),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  }).catch(() => null);

  if (response?.status === 404) return {
    member: false,
    boosting: false
  };

  if (response?.status !== 200) return {
    member: null,
    boosting: false
  };

  const body = (await response.json().catch(() => null)) as {
    premium_since?: unknown;
  } | null;
  return {
    member: true,
    boosting: typeof body?.premium_since === "string"
  };
};

export const isCommunityMember = async (discordId: string): Promise<boolean | null> => (await communityStatus(discordId)).member;

export const joinCommunity = async (discordId: string, accessToken: string): Promise<void> => {
  const token = serverEnv.DISCORD_BOT_TOKEN;

  if (!token || !isDiscordId(discordId)) return;

  await fetch(memberUrl(discordId), {
    method: "PUT",
    headers: botHeaders(token),
    body: JSON.stringify({ access_token: accessToken }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  }).catch(() => undefined);
};

const AVATAR_CACHE_MS = 60 * 60 * 1000;
const avatarCache = new Map<
  string,
  {
    url: string | null;
    expiresAt: number;
  }
>();

export const discordAvatarUrl = async (discordId: string): Promise<string | null> => {
  const token = serverEnv.DISCORD_BOT_TOKEN;

  if (!token || !isDiscordId(discordId)) return null;

  const cached = avatarCache.get(discordId);

  if (cached && cached.expiresAt > Date.now()) return cached.url;

  const response = await fetch(`${DISCORD_API}/users/${discordId}`, {
    headers: botHeaders(token),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  }).catch(() => null);

  if (response?.status !== 200) {
    if (response?.status === 404) avatarCache.set(discordId, {
      url: null,
      expiresAt: Date.now() + AVATAR_CACHE_MS
    });
    return null;
  }

  const body = (await response.json().catch(() => null)) as {
    avatar?: unknown;
  } | null;
  const url = typeof body?.avatar === "string" ? `https://cdn.discordapp.com/avatars/${discordId}/${body.avatar}.png?size=128` : null;
  avatarCache.set(discordId, {
    url,
    expiresAt: Date.now() + AVATAR_CACHE_MS
  });
  return url;
};