export const ANNOUNCEMENT_TIME_ZONE = "Europe/Paris";

export const ANNOUNCEMENT_SLOTS = [
  {
    hour: 8,
    minute: 30
  },
  {
    hour: 10,
    minute: 30
  },
  {
    hour: 14,
    minute: 0
  },
  {
    hour: 16,
    minute: 30
  }
] as const;

type LocalParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const formatter = new Intl.DateTimeFormat("en-US", {
  timeZone: ANNOUNCEMENT_TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit"
});

const readPart = (parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): number => Number(parts.find((part) => part.type === type)?.value ?? 0);

const localParts = (date: Date): LocalParts => {
  const parts = formatter.formatToParts(date);

  return {
    year: readPart(parts, "year"),
    month: readPart(parts, "month"),
    day: readPart(parts, "day"),
    hour: readPart(parts, "hour"),
    minute: readPart(parts, "minute"),
    second: readPart(parts, "second")
  };
};

const localAsUtc = ({ year, month, day, hour, minute, second }: LocalParts): number => Date.UTC(year, month - 1, day, hour, minute, second);

const localToUtc = (local: LocalParts): Date => {
  const target = localAsUtc(local);
  let timestamp = target;

  for (let step = 0; step < 3; step++) {
    const offset = localAsUtc(localParts(new Date(timestamp))) - timestamp;
    const next = target - offset;

    if (next === timestamp) break;

    timestamp = next;
  }

  return new Date(timestamp);
};

/** Slots available from now, earliest first. */
export function* slotCandidates(now: Date, maxDays = 3650): Generator<Date> {
  const today = localParts(now);

  for (let dayOffset = 0; dayOffset < maxDays; dayOffset++) {
    const day = new Date(Date.UTC(today.year, today.month - 1, today.day + dayOffset));

    for (const slot of ANNOUNCEMENT_SLOTS) {
      const candidate = localToUtc({
        year: day.getUTCFullYear(),
        month: day.getUTCMonth() + 1,
        day: day.getUTCDate(),
        hour: slot.hour,
        minute: slot.minute,
        second: 0
      });

      if (candidate.getTime() >= now.getTime()) yield candidate;
    }
  }
}