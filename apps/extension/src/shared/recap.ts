export const RECAP_FIRST_YEAR = 2027;
export const RECAP_TOP_SERVICES = 5;

const DECEMBER = 11;
const RECAP_OPENING_DAY = 10;
const MONTHS_PER_YEAR = 12;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

export type RecapService = {
  slug: string;
  name: string;
  color?: string;
};

export type RecapData = {
  year: number;
  total: number;
  services: Record<
    string,
    {
      name: string;
      color?: string;
      minutes: number;
    }
  >;
  months: number[];
  hours: number[];
  days: Record<string, number>;
};

export type RecapSummary = {
  year: number;
  total: number;
  months: number[];
  topMonth: number;
  services: (RecapService & {
    minutes: number;
  })[];
  favoriteHour: number;
  record: {
    month: number;
    day: number;
    minutes: number;
  };
};

export type RecapState = {
  year: number | null;
  enabled: boolean;
  seen: boolean;
  summary: RecapSummary | null;
};

export const isRecapEnabled = (setting: boolean | undefined, analyticsConsent: boolean): boolean => setting ?? analyticsConsent;

const isRecapOpen = (date: Date): boolean => date.getMonth() === DECEMBER && date.getDate() >= RECAP_OPENING_DAY;

export const isRecapCounting = (date: Date): boolean => date.getFullYear() >= RECAP_FIRST_YEAR && !isRecapOpen(date);

export const recapYearAt = (date: Date): number | null => (date.getFullYear() >= RECAP_FIRST_YEAR && isRecapOpen(date) ? date.getFullYear() : null);

const emptyRecap = (year: number): RecapData => ({
  year,
  total: 0,
  services: {},
  months: Array.from({ length: MONTHS_PER_YEAR }, () => 0),
  hours: Array.from({ length: HOURS_PER_DAY }, () => 0),
  days: {}
});

const increment = (values: number[], index: number): number[] => values.map((value, position) => (position === index ? value + 1 : value));

export const addRecapMinute = (data: RecapData | null, date: Date, services: RecapService[]): RecapData => {
  const base = data && data.year === date.getFullYear() ? data : emptyRecap(date.getFullYear());
  const dayKey = `${date.getMonth() + 1}-${date.getDate()}`;
  const counted = { ...base.services };

  for (const { slug, name, color } of services)
    counted[slug] = {
      name,
      color,
      minutes: (counted[slug]?.minutes ?? 0) + 1
    };

  return {
    year: base.year,
    total: base.total + 1,
    services: counted,
    months: increment(base.months, date.getMonth()),
    hours: increment(base.hours, date.getHours()),
    days: {
      ...base.days,
      [dayKey]: (base.days[dayKey] ?? 0) + 1
    }
  };
};

const indexOfMax = (values: number[]): number => values.indexOf(Math.max(...values));

export const summarizeRecap = (data: RecapData | null, year: number): RecapSummary | null => {
  if (!data || data.year !== year || data.total < MINUTES_PER_HOUR) return null;

  const [recordKey, recordMinutes] = Object.entries(data.days).sort((left, right) => right[1] - left[1])[0];
  const [month, day] = recordKey.split("-").map(Number);

  return {
    year,
    total: data.total,
    months: data.months,
    topMonth: indexOfMax(data.months),
    services: Object.entries(data.services)
      .map(([slug, service]) => ({ slug, ...service }))
      .sort((left, right) => right.minutes - left.minutes)
      .slice(0, RECAP_TOP_SERVICES),
    favoriteHour: indexOfMax(data.hours),
    record: {
      month: month - 1,
      day,
      minutes: recordMinutes
    }
  };
};