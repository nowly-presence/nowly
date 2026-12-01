import type { CreatorRunData, StoredPresence } from "@/shared/types/presence";

const CREATOR_SLUG = /^local-[0-9a-f]{8}$/;

export const isCreatorSlug = (slug: string): boolean => CREATOR_SLUG.test(slug);

export const isCreatorPresence = (
  presence: StoredPresence
): presence is StoredPresence & {
  creator: CreatorRunData;
} => presence.source === "creator" && Boolean(presence.creator);