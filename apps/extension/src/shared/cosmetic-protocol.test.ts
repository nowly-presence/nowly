import { describe, expect, it } from "vitest";
import { MAX_ZONE_AREA, MAX_ZONES, parseSandboxMessage } from "@/shared/cosmetic-protocol";

const zone = {
  cosmetic: "dragon",
  id: "body",
  label: "Dragon",
  rect: {
    x: 1,
    y: 1,
    width: 40,
    height: 40
  }
};

const zonesOf = (zones: unknown[]) => {
  const message = parseSandboxMessage({
    type: "zones",
    zones
  });
  return message?.type === "zones" ? message.zones : null;
};

describe("sandbox messages", () => {
  it("accepts a valid zone", () => {
    expect(zonesOf([zone])).toEqual([zone]);
  });

  it("drops oversized, malformed or wordy zones and caps their number", () => {
    expect(
      zonesOf([
        {
          ...zone,
          rect: {
            x: 0,
            y: 0,
            width: 400,
            height: 40
          }
        },
        {
          ...zone,
          rect: {
            x: Number.NaN,
            y: 0,
            width: 10,
            height: 10
          }
        },
        {
          ...zone,
          label: "x".repeat(81)
        },
        zone
      ])
    ).toEqual([zone]);
    expect(
      zonesOf(
        Array.from({ length: 20 }, (_, index) => ({
          ...zone,
          id: `z${index}`
        }))
      )
    ).toHaveLength(MAX_ZONES);
  });

  it("drops duplicates and caps the total clickable surface", () => {
    expect(zonesOf([zone, zone])).toEqual([zone]);
    const big = (id: string) => ({
      ...zone,
      id,
      rect: {
        x: 0,
        y: 0,
        width: 160,
        height: 160
      }
    });
    const kept = zonesOf(["a", "b", "c", "d", "e"].map(big)) ?? [];
    expect(kept.reduce((sum, { rect }) => sum + rect.width * rect.height, 0)).toBeLessThanOrEqual(MAX_ZONE_AREA);
    expect(kept.length).toBeGreaterThan(0);
  });

  it("ignores anything else", () => {
    for (const data of [
      null,
      "ready",
      { type: "storage" },
      { type: "zones" }
    ])
      expect(parseSandboxMessage(data)).toBeNull();
  });
});