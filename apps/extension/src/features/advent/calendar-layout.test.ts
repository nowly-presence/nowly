import { describe, expect, it } from "vitest";
import { CALENDAR_COLUMNS, CALENDAR_ROWS, DOORS } from "@/features/advent/calendar-layout";

describe("calendar layout", () => {
  it("places 24 doors that fill the board without overlapping", () => {
    expect(DOORS.map((door) => door.day).sort((a, b) => a - b)).toEqual(Array.from({ length: 24 }, (_, index) => index + 1));

    const cells = DOORS.flatMap(({ column, row, width, height }) =>
      Array.from({ length: width * height }, (_, index) => `${column + (index % width)}:${row + Math.floor(index / width)}`)
    );

    expect(cells).toHaveLength(CALENDAR_COLUMNS * CALENDAR_ROWS);
    expect(new Set(cells).size).toBe(cells.length);
  });
});