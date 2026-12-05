import { apiFetch as request } from "@/lib/api-client";

export type StatsSite = "extension" | "web";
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

const get = async <T>(path: string, params: Record<string, string | number>): Promise<T> => {
  const response = await request(
    `/admin/stats/${path}?${new URLSearchParams(
      Object.entries(params).map(([key, value]) => [
        key,
        String(value)
      ])
    )}`
  );

  if (!response.ok) throw new Error(`HTTP_${response.status}`);

  return (await response.json()) as T;
};

export const fetchEvents = (site: StatsSite, days: number) =>
  get<{
    events: EventTotal[];
    properties: EventProperty[];
  }>("events", { site, days });

export const fetchSeries = async (site: StatsSite, days: number, event: string) =>
  (
    await get<{
      series: SeriesPoint[];
    }>("series", { site, days, event })
  ).series;

export const fetchValues = async (site: StatsSite, days: number, event: string, property: string) =>
  (
    await get<{
      values: PropertyValue[];
    }>("values", { site, days, event, property })
  ).values;