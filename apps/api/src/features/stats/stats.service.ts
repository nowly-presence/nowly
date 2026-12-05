import { serverEnv } from "@nowly/env/server";
import { CHANNELS } from "@nowly/telemetry";

export type StatsSite = keyof typeof CHANNELS;

const DAY_MS = 86_400_000;

export class StatsUnavailableError extends Error {}

// Read-only proxy to the self-hosted Umami API. The key never leaves the server.
const umami = async <T>(site: StatsSite, path: string, days: number, params: Record<string, string> = {}): Promise<T> => {
  const key = serverEnv.UMAMI_API_KEY;

  if (!key) throw new StatsUnavailableError("NO_KEY");

  const now = Date.now();
  const url = new URL(`/api/websites/${CHANNELS[site]}/${path}`, serverEnv.UMAMI_URL);

  url.search = new URLSearchParams({
    startAt: String(now - days * DAY_MS),
    endAt: String(now),
    ...params
  }).toString();

  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10_000),
      redirect: "error"
    });

    if (!response.ok) throw new StatsUnavailableError(`UPSTREAM_${response.status}`);

    return (await response.json()) as T;
  } catch (error) {
    throw error instanceof StatsUnavailableError ? error : new StatsUnavailableError("UNREACHABLE");
  }
};

export type EventTotal = {
  name: string;
  total: number;
};
export type EventProperty = {
  event: string;
  property: string;
  total: number;
};
export type PropertyValue = {
  value: string;
  total: number;
};
export type SeriesPoint = {
  day: string;
  total: number;
};

export const eventTotals = async (site: StatsSite, days: number): Promise<EventTotal[]> =>
  (
    await umami<
      {
        name: string;
        pageviews: string;
      }[]
    >(site, "metrics/expanded", days, {
      type: "event",
      limit: "100"
    })
  ).map(({ name, pageviews }) => ({
    name,
    total: Number(pageviews)
  }));

export const eventProperties = async (site: StatsSite, days: number): Promise<EventProperty[]> =>
  (
    await umami<
      {
        eventName: string;
        propertyName: string;
        total: number;
      }[]
    >(site, "event-data/properties", days)
  ).map(({ eventName, propertyName, total }) => ({
    event: eventName,
    property: propertyName,
    total
  }));

export const propertyValues = async (site: StatsSite, days: number, event: string, property: string): Promise<PropertyValue[]> =>
  (
    await umami<
      {
        value: string;
        total: number;
      }[]
    >(site, "event-data/values", days, {
      eventName: event,
      propertyName: property
    })
  ).map(({ value, total }) => ({
    value: String(value),
    total
  }));

export const eventSeries = async (site: StatsSite, days: number, event: string): Promise<SeriesPoint[]> =>
  (
    await umami<
      {
        x: string;
        t: string;
        y: number;
      }[]
    >(site, "events/series", days, {
      unit: "day",
      timezone: "UTC"
    })
  )
    .filter(({ x }) => x === event)
    .map(({ t, y }) => ({
      day: t.slice(0, 10),
      total: y
    }));