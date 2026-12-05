import { getEffectiveApiUrl } from "@/background/services/api-state";
import { FEATURE_FLAG_SEED_KEY, FEATURE_FLAGS_KEY } from "@/shared/feature-flags";
import { featureFlagsPublicSchema } from "@nowly/shared/feature-flags";

// ponytail: no size cap on the answer, the API list is staff-written and small.
export const refreshFeatureFlags = async (): Promise<void> => {
  const stored = await chrome.storage.local.get([FEATURE_FLAG_SEED_KEY, FEATURE_FLAGS_KEY]);

  // Random per install, only ever read here: it picks the share of people a percentage reaches and is never sent.
  if (typeof stored[FEATURE_FLAG_SEED_KEY] !== "string") await chrome.storage.local.set({ [FEATURE_FLAG_SEED_KEY]: crypto.randomUUID() });

  const apiBaseUrl = getEffectiveApiUrl();

  try {
    const response = await fetch(`${apiBaseUrl}/extension/flags`, {
      signal: AbortSignal.timeout(10_000),
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      redirect: "error"
    });

    if (!response.ok) return;

    const answer = featureFlagsPublicSchema.safeParse(await response.json());

    if (answer.success) await chrome.storage.local.set({
      [FEATURE_FLAGS_KEY]: {
        apiBaseUrl,
        flags: answer.data.flags
      }
    });
  } catch {
    // Offline or API down: keep the last known flags.
  }
};