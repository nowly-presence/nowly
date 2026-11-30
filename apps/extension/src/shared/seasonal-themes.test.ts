import { describe, expect, it } from "vitest";
import { isSeasonOverride, msUntilNextDay, resolveSeason, seasonForDate } from "@/shared/seasonal-themes";

const local = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour);

describe("seasonal-themes", () => {
  it("themes the whole month of December and nothing else", () => {
    expect(seasonForDate(local(2026, 11, 30))).toBeNull();
    expect(seasonForDate(local(2026, 12, 1, 0))).toBe("winter");
    expect(seasonForDate(local(2026, 12, 31, 23))).toBe("winter");
    expect(seasonForDate(local(2027, 1, 1, 0))).toBeNull();
    expect(seasonForDate(local(2026, 10, 31))).toBeNull();
  });

  it("handles the setting and the override", () => {
    const june = local(2026, 6, 1);

    expect(
      resolveSeason({
        enabled: true,
        date: june,
        override: "winter"
      })
    ).toBe("winter");
    expect(
      resolveSeason({
        enabled: false,
        date: june,
        override: "winter"
      })
    ).toBeNull();
    expect(
      resolveSeason({
        enabled: true,
        date: local(2026, 12, 5),
        override: "none"
      })
    ).toBeNull();
    expect(isSeasonOverride("winter")).toBe(true);
    expect(isSeasonOverride("halloween")).toBe(false);
  });

  it("counts down to the next local midnight", () => {
    expect(msUntilNextDay(local(2026, 10, 31, 23))).toBe(60 * 60 * 1000);
  });
});