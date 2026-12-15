// F0 allows 2 million characters per sliding hour (~33,300/min). Reserve 19,000/min
// for Nowly so other clients sharing this key retain a meaningful portion of the quota.
const CHARACTERS_PER_MINUTE = 19_000;
const MINUTE_MS = 60_000;

let readyAt = 0;

/**
 * Reserves a place in this process's queue based on billable characters.
 * This cannot account for another API instance or an external client using the key.
 */
export const waitForTurn = async (characters: number, maxWaitMs = Number.POSITIVE_INFINITY): Promise<void> => {
  const now = Date.now();
  const delay = Math.max(0, readyAt - now);

  if (delay > maxWaitMs) throw new Error("The translation queue is too long.");

  readyAt = now + delay + (characters / CHARACTERS_PER_MINUTE) * MINUTE_MS;

  if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
};