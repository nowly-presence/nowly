import { presenceSlug } from "@nowly/presence-creator/creator-draft";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";
import type { InstalledPresences } from "@/shared/types";

export const CREATOR_STORE_SEEN_KEY = "creatorStoreSeen";

export const loadStoreSeen = async (): Promise<string[]> => {
  const value: unknown = (await chrome.storage.local.get(CREATOR_STORE_SEEN_KEY))[CREATOR_STORE_SEEN_KEY];
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
};

export const hasStoreRelease = (draft: CreatorDraft, presences: InstalledPresences): boolean => {
  const stored = presences[presenceSlug(draft.name)];
  return Boolean(stored) && stored.source !== "creator";
};

export const runsLocally = (draft: CreatorDraft, presences: InstalledPresences, storeSeen: readonly string[]): boolean =>
  !hasStoreRelease(draft, presences) && (draft.submission?.status !== "published" || storeSeen.includes(draft.id));