import { useCallback, useEffect, useState } from "react";
import { sendMessage } from "@/lib/messages";
import { DISCORD_PROMPT_KEY, dismissDiscordPrompt, isDiscordPromptDue, isDiscordPromptState, loadDiscordPrompt, type DiscordPromptState } from "@/shared/discord-prompt";
import { isReviewPromptState, loadReviewPrompt, REVIEW_PROMPT_KEY, type ReviewPromptState } from "@/shared/review-prompt";

const SHOW_DELAY_MS = 1500;

export const useDiscordPrompt = (eligible: boolean, discordId: string | null) => {
  const [cleared, setCleared] = useState(false);
  const [stored, setStored] = useState<DiscordPromptState | null | undefined>(undefined);
  const [review, setReview] = useState<ReviewPromptState | null | undefined>(undefined);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    void loadDiscordPrompt().then(setStored);
    void loadReviewPrompt().then(setReview);
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== "local") return;

      if (DISCORD_PROMPT_KEY in changes) {
        const next: unknown = changes[DISCORD_PROMPT_KEY].newValue;
        setStored(isDiscordPromptState(next) ? next : null);
      }

      if (REVIEW_PROMPT_KEY in changes) {
        const next: unknown = changes[REVIEW_PROMPT_KEY].newValue;
        setReview(isReviewPromptState(next) ? next : null);
      }
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  const due = eligible && stored !== undefined && review !== undefined && isDiscordPromptDue(stored, review, Date.now());

  useEffect(() => {
    if (!due) return setSettled(false);

    const timer = window.setTimeout(() => setSettled(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [due]);

  useEffect(() => {
    if (!due) return setCleared(false);

    if (!discordId) return setCleared(true);

    let active = true;
    sendMessage("CHECK_DISCORD_MEMBER", { discordId })
      .then(({ member }) => {
        if (!active) return;

        if (member) void dismissDiscordPrompt();
        else setCleared(true);
      })
      .catch(() => active && setCleared(true));
    return () => {
      active = false;
    };
  }, [due, discordId]);

  const dismiss = useCallback(() => void dismissDiscordPrompt(), []);

  return {
    open: due && settled && cleared,
    dismiss
  };
};