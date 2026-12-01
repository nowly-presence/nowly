import type { BroadcastActivity, CurrentActivity } from "@/shared/types";

export const broadcastActivities = (current: CurrentActivity | null): BroadcastActivity[] => (current ? [current, ...(current.others ?? [])] : []);

export const broadcastSlugs = (current: CurrentActivity | null): string[] => broadcastActivities(current).map((activity) => activity.slug);