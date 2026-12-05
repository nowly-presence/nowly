import { z } from "zod";

// First extension version whose client reads flags: older ones never show a flagged feature.
export const FEATURE_FLAG_MIN_VERSION = "2.6.6";

/** Opaque id the code refers to. The readable label stays on the staff side and is never served publicly. */
export const FEATURE_FLAG_ID_PATTERN = /^f_[a-z0-9]{8}$/;

export const featureFlagInputSchema = z.strictObject({
  label: z.string().trim().min(1).max(80),
  note: z.string().trim().max(500).default(""),
  percent: z.number().int().min(0).max(100)
});

export type FeatureFlagInput = z.infer<typeof featureFlagInputSchema>;

export type FeatureFlag = FeatureFlagInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  /** Set once the feature is final: served as 100 for good and locked, until the wrapper is removed from the code and the flag deleted. */
  publishedAt: string | null;
};

/** Public answer: opaque id to percentage, nothing else. */
export const featureFlagsPublicSchema = z.strictObject({ flags: z.record(z.string().regex(FEATURE_FLAG_ID_PATTERN), z.number().int().min(0).max(100)) });

export type FeatureFlagsPublic = z.infer<typeof featureFlagsPublicSchema>;

const bucketOf = (seed: string, id: string): number => {
  let hash = 0x811c9dc5;

  for (const char of `${seed}:${id}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;

  return hash % 100;
};

/** 0 hides for everyone, 100 shows for everyone, in between a stable share of installs (seed stays on the device). */
export const flagEnabled = (seed: string, id: string, percent: number | undefined): boolean =>
  percent !== undefined && percent > 0 && (percent >= 100 || bucketOf(seed, id) < percent);