import { describe, expect, it } from "vitest";
import { addRecapMinute, isRecapCounting, isRecapEnabled, recapYearAt, summarizeRecap, type RecapData } from "@/shared/recap";

const youtube = {
  slug: "youtube",
  name: "YouTube"
};
const spotify = {
  slug: "spotify",
  name: "Spotify"
};

const fill = (data: RecapData | null, date: Date, minutes: number, services = [youtube]): RecapData => {
  let next = data;

  for (let index = 0; index < minutes; index += 1) next = addRecapMinute(next, date, services);

  if (!next) throw new Error("empty recap");

  return next;
};

describe("recap", () => {
  it("opens every year from 10 December to the end of the year and counts the rest of the time", () => {
    expect(isRecapCounting(new Date(2026, 11, 31, 23, 59))).toBe(false);
    expect(isRecapCounting(new Date(2027, 0, 1, 0, 0))).toBe(true);
    expect(recapYearAt(new Date(2026, 11, 20))).toBeNull();

    for (const year of [2027, 2028, 2035]) {
      expect(isRecapCounting(new Date(year, 0, 1))).toBe(true);
      expect(isRecapCounting(new Date(year, 11, 9, 23, 59))).toBe(true);
      expect(isRecapCounting(new Date(year, 11, 10))).toBe(false);
      expect(recapYearAt(new Date(year, 11, 9, 23, 59))).toBeNull();
      expect(recapYearAt(new Date(year, 11, 10))).toBe(year);
      expect(recapYearAt(new Date(year, 11, 31, 23, 59))).toBe(year);
      expect(recapYearAt(new Date(year + 1, 0, 1))).toBeNull();
    }
  });

  it("follows the analytics consent until the user chooses", () => {
    expect(isRecapEnabled(undefined, true)).toBe(true);
    expect(isRecapEnabled(undefined, false)).toBe(false);
    expect(isRecapEnabled(false, true)).toBe(false);
    expect(isRecapEnabled(true, false)).toBe(true);
  });

  it("counts shared time once and each service separately", () => {
    let data = fill(null, new Date(2027, 2, 4, 22), 90, [youtube, spotify]);
    data = fill(data, new Date(2027, 4, 9, 8), 30);
    const summary = summarizeRecap(data, 2027);

    expect(summary?.total).toBe(120);
    expect(summary?.services.map((service) => [service.slug, service.minutes])).toEqual([
      ["youtube", 120],
      ["spotify", 90]
    ]);
    expect(summary?.topMonth).toBe(2);
    expect(summary?.favoriteHour).toBe(22);
    expect(summary?.record).toEqual({
      month: 2,
      day: 4,
      minutes: 90
    });
  });

  it("starts over on a new year and hides less than an hour", () => {
    const data = fill(null, new Date(2027, 0, 1), 59);

    expect(summarizeRecap(data, 2027)).toBeNull();
    expect(addRecapMinute(data, new Date(2028, 0, 1), [youtube]).total).toBe(1);
  });
});