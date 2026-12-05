import { featureFlagsPublicSchema } from "@nowly/shared/feature-flags";

export const FEATURE_FLAGS_KEY = "featureFlags";
export const FEATURE_FLAG_SEED_KEY = "featureFlagSeed";

export type StoredFlags = {
  apiBaseUrl: string;
  flags: Record<string, number>;
};

export const parseStoredFlags = (value: unknown): StoredFlags | null => {
  if (!value || typeof value !== "object" || !("apiBaseUrl" in value) || typeof value.apiBaseUrl !== "string") return null;

  const answer = featureFlagsPublicSchema.safeParse({ flags: "flags" in value ? value.flags : null });

  return answer.success ? { apiBaseUrl: value.apiBaseUrl, flags: answer.data.flags } : null;
};