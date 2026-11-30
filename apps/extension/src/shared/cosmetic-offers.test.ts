import { describe, expect, it } from "vitest";
import { adventKey, itemStatus, localDay, offerState, planSeries } from "@nowly/shared/cosmetic-offers";

const door = (day: number) => ({
  opensOn: `2026-12-${String(day).padStart(2, "0")}`,
  closesOn: "2026-12-31",
  timeZone: "local"
});

const at = (iso: string) => new Date(iso);

const openDoors = (now: Date, offset = 60) =>
  Array.from({ length: 24 }, (_, index) => index + 1).filter((day) => offerState(door(day), now, offset) === "open");

describe("advent doors", () => {
  it("opens only door 1 on December 1 and only doors 1 and 2 on December 2", () => {
    expect(openDoors(at("2026-11-30T22:59:59Z"))).toEqual([]);
    expect(openDoors(at("2026-11-30T23:00:00Z"))).toEqual([1]);
    expect(openDoors(at("2026-12-01T22:59:59Z"))).toEqual([1]);
    expect(openDoors(at("2026-12-01T23:00:00Z"))).toEqual([1, 2]);
    expect(openDoors(at("2026-12-23T23:00:00Z"))).toHaveLength(24);
  });

  it("opens each door at local midnight wherever the user lives", () => {
    expect(openDoors(at("2026-12-01T04:59:00Z"), -300)).toEqual([]);
    expect(openDoors(at("2026-12-01T05:00:00Z"), -300)).toEqual([1]);
    expect(openDoors(at("2026-11-30T15:00:00Z"), 540)).toEqual([1]);
    expect(openDoors(at("2026-11-30T14:59:00Z"), 540)).toEqual([]);
  });

  it("never trusts a fake zone beyond UTC+14", () => {
    for (const offset of [840, 2000, 100_000, Number.NaN]) expect(openDoors(at("2026-11-30T09:59:00Z"), offset)).toEqual([]);

    expect(openDoors(at("2026-11-30T10:00:00Z"), 100_000)).toEqual([1]);
  });

  it("can still follow a fixed zone", () => {
    expect(
      offerState(
        {
          ...door(1),
          timeZone: "Europe/Paris"
        },
        at("2026-11-30T23:00:00Z"),
        -600
      )
    ).toBe("open");
  });

  it("keeps a missed door open until the last day, then closes all", () => {
    expect(offerState(door(1), at("2026-12-31T22:00:00Z"), 60)).toBe("open");
    expect(offerState(door(1), at("2026-12-31T23:00:00Z"), 60)).toBe("closed");
    expect(offerState(door(3), at("2026-12-01T12:00:00Z"), 60)).toBe("upcoming");
  });

  it("closes malformed windows and never ends without a last day", () => {
    expect(
      offerState(
        {
          ...door(1),
          opensOn: "2026-12-1"
        },
        at("2026-12-05T12:00:00Z")
      )
    ).toBe("closed");
    expect(
      offerState(
        {
          ...door(1),
          timeZone: "Mars/Olympus"
        },
        at("2026-12-05T12:00:00Z")
      )
    ).toBe("closed");
    expect(
      offerState(
        {
          ...door(1),
          closesOn: null
        },
        at("2031-01-01T00:00:00Z")
      )
    ).toBe("open");
  });

  it("pads keys and local days", () => {
    expect(adventKey(2026, 1)).toBe("avent-2026-01");
    expect(localDay(new Date(2026, 11, 1))).toBe("2026-12-01");
  });
});

describe("offer series", () => {
  it("plans one key per step with a common, relative or open end", () => {
    const base = {
      prefix: "avent-2026-",
      count: 24,
      firstNumber: 1,
      digits: 2,
      firstDay: "2026-12-01",
      everyDays: 1
    };
    const advent = planSeries({
      ...base,
      closing: {
        type: "date",
        day: "2026-12-31"
      }
    });
    expect(advent).toHaveLength(24);
    expect(advent[0]).toEqual({
      key: "avent-2026-01",
      opensOn: "2026-12-01",
      closesOn: "2026-12-31"
    });
    expect(advent[23]).toEqual({
      key: "avent-2026-24",
      opensOn: "2026-12-24",
      closesOn: "2026-12-31"
    });
    expect(
      planSeries({
        ...base,
        count: 3,
        everyDays: 7,
        closing: {
          type: "after",
          days: 2
        }
      }).map(({ opensOn, closesOn }) => [opensOn, closesOn])
    ).toEqual([
      ["2026-12-01", "2026-12-02"],
      ["2026-12-08", "2026-12-09"],
      ["2026-12-15", "2026-12-16"]
    ]);
    expect(
      planSeries({
        ...base,
        count: 2,
        everyDays: 0,
        closing: { type: "never" }
      })
    ).toEqual([
      {
        key: "avent-2026-01",
        opensOn: "2026-12-01",
        closesOn: null
      },
      {
        key: "avent-2026-02",
        opensOn: "2026-12-01",
        closesOn: null
      }
    ]);
    expect(
      planSeries({
        ...base,
        count: 999,
        closing: { type: "never" }
      })
    ).toHaveLength(64);
  });
});

describe("item status", () => {
  const offer = (extra: Record<string, unknown>) => ({
    itemId: "a",
    status: "published",
    opensOn: "2026-12-01",
    closesOn: "2026-12-31",
    timeZone: "Europe/Paris",
    conditions: [],
    ...extra
  });
  const now = at("2026-12-05T12:00:00Z");

  it("reads the most visible state of the keys that give an item", () => {
    expect(itemStatus("a", false, [], now)).toBe("draft");
    expect(itemStatus("a", false, [offer({ status: "draft" })], now)).toBe("draft");
    expect(itemStatus("a", false, [offer({ opensOn: "2026-12-20" })], now)).toBe("scheduled");
    expect(
      itemStatus(
        "a",
        false,
        [
          offer({ opensOn: "2026-12-20" }),
          offer({})
        ],
        now
      )
    ).toBe("public");
    expect(itemStatus("a", false, [offer({ closesOn: "2026-12-02" })], now)).toBe("ended");
    expect(
      itemStatus(
        "a",
        false,
        [
          offer({
            conditions: [{ type: "staff" }]
          })
        ],
        now
      )
    ).toBe("draft");
    expect(itemStatus("a", true, [offer({})], now)).toBe("retired");
  });
});