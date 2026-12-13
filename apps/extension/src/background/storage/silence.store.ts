import type { Silence } from "@/shared/presence-silence";

export const SILENCE_KEY = "silentPresence";

export const getSilence = async (): Promise<Silence | null> => {
  const result = await chrome.storage.session.get(SILENCE_KEY);
  return (result[SILENCE_KEY] as Silence | undefined) ?? null;
};

export const setSilence = async (silence: Silence | null): Promise<void> => {
  if (silence) await chrome.storage.session.set({ [SILENCE_KEY]: silence });
  else await chrome.storage.session.remove(SILENCE_KEY);
};