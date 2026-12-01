export const NOWLY_DISCORD_APP_ID = "1510223984392671302";

export const DISCORD_APP_ID_PATTERN = /^\d{17,20}$/;

export const isDiscordAppId = (value: unknown): value is string => typeof value === "string" && DISCORD_APP_ID_PATTERN.test(value);

export const discordAppIdOf = (declared: unknown): string | null => {
  if (declared === undefined || declared === "") return NOWLY_DISCORD_APP_ID;

  return isDiscordAppId(declared) ? declared : null;
};