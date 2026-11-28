// The F0 tier allows 2 million characters per sliding hour, about 33 300 per minute.
const CHARACTERS_PER_MINUTE = 33_000;
const MINUTE_MS = 60_000;

let readyAt = 0;

/**
 * Waits until the characters sent before are paid for. The first request leaves
 * at once, whatever its size.
 *
 * ponytail: one in-memory queue per API instance, so a large batch delays the
 * calls behind it and the bot sharing the quota is only handled by the 429
 * retries. Add priorities or a shared counter if that shows.
 */
export const waitForTurn = async (characters: number, maxWaitMs = Number.POSITIVE_INFINITY): Promise<void> => {
  const now = Date.now();
  const delay = Math.max(0, readyAt - now);

  if (delay > maxWaitMs) throw new Error("The translation queue is too long.");

  readyAt = now + delay + (characters / CHARACTERS_PER_MINUTE) * MINUTE_MS;

  if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
};