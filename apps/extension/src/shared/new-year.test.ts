import { describe, expect, it } from "vitest";
import { countdownUntilNewYear, isNewYearCountdownWindow, isNewYearWindow, NEW_YEAR_YEAR, secondsUntilNewYear } from "@/shared/new-year";

describe("New Year window", () => {
  it("opens on January 1 at midnight local time", () => {
    expect(isNewYearWindow(new Date(NEW_YEAR_YEAR, 0, 1, 0, 0, 0, 0))).toBe(true);
    expect(isNewYearWindow(new Date(NEW_YEAR_YEAR - 1, 11, 31, 23, 59, 59, 999))).toBe(false);
  });

  it("closes after January 31 at 23:59 local time", () => {
    expect(isNewYearWindow(new Date(NEW_YEAR_YEAR, 0, 31, 23, 59, 59, 999))).toBe(true);
    expect(isNewYearWindow(new Date(NEW_YEAR_YEAR, 1, 1, 0, 0, 0, 0))).toBe(false);
  });
});

describe("New Year countdown", () => {
  it("counts days, hours, minutes and seconds in December", () => {
    expect(countdownUntilNewYear(new Date(NEW_YEAR_YEAR - 1, 11, 31, 23, 59, 59, 0))).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1
    });
    expect(countdownUntilNewYear(new Date(NEW_YEAR_YEAR - 1, 11, 28, 12, 0, 0, 0))).toEqual({
      days: 3,
      hours: 12,
      minutes: 0,
      seconds: 0
    });
  });

  it("is hidden outside December and once the new year has started", () => {
    expect(countdownUntilNewYear(new Date(NEW_YEAR_YEAR - 1, 10, 30, 12, 0, 0, 0))).toBeNull();
    expect(countdownUntilNewYear(new Date(NEW_YEAR_YEAR, 0, 1, 0, 0, 0, 0))).toBeNull();
  });
});

describe("last minute countdown", () => {
  it("counts the final sixty seconds", () => {
    expect(secondsUntilNewYear(new Date(NEW_YEAR_YEAR - 1, 11, 31, 23, 59, 0, 0))).toBe(60);
    expect(secondsUntilNewYear(new Date(NEW_YEAR_YEAR - 1, 11, 31, 23, 59, 59, 0))).toBe(1);
    expect(secondsUntilNewYear(new Date(NEW_YEAR_YEAR, 0, 1, 0, 0, 0, 0))).toBeNull();
  });
});

describe("header countdown window", () => {
  it("runs from December 1 to January 31", () => {
    expect(isNewYearCountdownWindow(new Date(NEW_YEAR_YEAR - 1, 11, 1, 0, 0, 0, 0))).toBe(true);
    expect(isNewYearCountdownWindow(new Date(NEW_YEAR_YEAR, 0, 31, 23, 59, 59, 999))).toBe(true);
    expect(isNewYearCountdownWindow(new Date(NEW_YEAR_YEAR - 1, 10, 30, 23, 59, 59, 999))).toBe(false);
    expect(isNewYearCountdownWindow(new Date(NEW_YEAR_YEAR, 1, 1, 0, 0, 0, 0))).toBe(false);
  });
});