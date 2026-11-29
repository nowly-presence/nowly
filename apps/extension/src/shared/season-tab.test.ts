import { describe, expect, it } from "vitest";
import { seasonTab } from "@/shared/season-tab";

const december = new Date(2026, 11, 3);
const january = new Date(2027, 0, 3);

describe("season tab", () => {
  it("shows the calendar in December and the locker afterwards for owners", () => {
    expect(
      seasonTab({
        date: december,
        seasonal: true,
        choice: undefined,
        owned: 0
      })
    ).toBe("calendar");
    expect(
      seasonTab({
        date: january,
        seasonal: true,
        choice: undefined,
        owned: 2
      })
    ).toBe("locker");
    expect(
      seasonTab({
        date: january,
        seasonal: true,
        choice: undefined,
        owned: 0
      })
    ).toBeNull();
  });

  it("follows the setting and the developer preview", () => {
    expect(
      seasonTab({
        date: december,
        seasonal: true,
        choice: false,
        owned: 3
      })
    ).toBeNull();
    expect(
      seasonTab({
        date: december,
        seasonal: false,
        choice: undefined,
        owned: 0
      })
    ).toBeNull();
    expect(
      seasonTab({
        date: december,
        seasonal: false,
        choice: true,
        owned: 0
      })
    ).toBe("calendar");
    expect(
      seasonTab({
        date: january,
        seasonal: false,
        choice: undefined,
        owned: 0,
        preview: true
      })
    ).toBe("calendar");
  });
});