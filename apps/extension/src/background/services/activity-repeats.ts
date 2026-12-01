import type { NativeActivity, PresencePayload } from "@/shared/types";

const REFRESH_MS = 15_000;
const TIMESTAMP_TOLERANCE_SECONDS = 2;

export type SentActivities = {
  activities: NativeActivity[];
  sentAt: number;
};

const sameTime = (a: number | undefined, b: number | undefined): boolean =>
  a === undefined || b === undefined ? a === b : Math.abs(a - b) <= TIMESTAMP_TOLERANCE_SECONDS;

const withoutTimes = (presence: PresencePayload): string =>
  JSON.stringify({
    ...presence,
    startTime: undefined,
    endTime: undefined
  });

const sameActivity = (a: NativeActivity, b: NativeActivity): boolean =>
  a.appId === b.appId &&
  sameTime(a.presence.startTime, b.presence.startTime) &&
  sameTime(a.presence.endTime, b.presence.endTime) &&
  withoutTimes(a.presence) === withoutTimes(b.presence);

export const isRepeatedActivity = (last: SentActivities | null, activities: NativeActivity[], now: number): boolean =>
  last !== null &&
  now - last.sentAt < REFRESH_MS &&
  last.activities.length === activities.length &&
  last.activities.every((activity, index) => sameActivity(activity, activities[index]));