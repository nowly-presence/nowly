import type { ContentRefusal } from "@nowly/shared/content-rules";

export const CONTENT_REFUSAL_KEYS = {
  ADULT_SITE: "content.refusedAdult",
  MALICIOUS_SITE: "content.refusedMalicious",
  DISCORD_APP_RESERVED: "content.refusedDiscordApp"
} as const satisfies Record<ContentRefusal, string>;