import type { ReviewPromptState } from "@/shared/review-prompt";

export const DISCORD_PROMPT_KEY = "discordPrompt";
export const DISCORD_PROMPT_DELAY_MS = 7 * 24 * 60 * 60 * 1000;

export type DiscordPromptState = {
  dismissedAt: number;
};

export const isDiscordPromptState = (value: unknown): value is DiscordPromptState =>
  Boolean(value) && typeof value === "object" && typeof (value as DiscordPromptState).dismissedAt === "number";

export const isDiscordPromptDue = (state: DiscordPromptState | null, review: ReviewPromptState | null, now: number): boolean =>
  !state && review?.dismissedAt !== undefined && now - review.dismissedAt >= DISCORD_PROMPT_DELAY_MS;

export const loadDiscordPrompt = async (): Promise<DiscordPromptState | null> => {
  const result = await chrome.storage.local.get(DISCORD_PROMPT_KEY);
  return isDiscordPromptState(result[DISCORD_PROMPT_KEY]) ? result[DISCORD_PROMPT_KEY] : null;
};

export const dismissDiscordPrompt = (now = Date.now()): Promise<void> =>
  chrome.storage.local.set({
    [DISCORD_PROMPT_KEY]: { dismissedAt: now }
  });