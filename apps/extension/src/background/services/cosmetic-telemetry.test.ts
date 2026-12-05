import { describe, expect, it } from "vitest";
import { eventSchema } from "@nowly/telemetry";
import { redeemFingerprint } from "@nowly/shared/redeem-codes";
import { cosmeticName, equipChanges } from "@/background/services/cosmetic-telemetry";

describe("cosmetic telemetry", () => {
  it("diffs equipped lists, including a swap in an exclusive slot", () => {
    expect(equipChanges(["a", "b"], ["b", "c"])).toEqual({
      enabled: ["c"],
      disabled: ["a"]
    });
    expect(equipChanges(undefined, ["a"])).toEqual({
      enabled: ["a"],
      disabled: []
    });
  });

  it("fingerprints a redeem code the same way whatever its formatting", async () => {
    const print = await redeemFingerprint("abcd-efgh-jkmn-pqrs");

    expect(print).toMatch(/^[0-9a-f]{12}$/);
    expect(await redeemFingerprint("ABCD EFGH JKMN PQRS")).toBe(print);
    expect(
      eventSchema.safeParse({
        id: crypto.randomUUID(),
        name: "redeem_code_used",
        source: "extension",
        data: { code: print }
      }).success
    ).toBe(true);
    expect(
      eventSchema.safeParse({
        id: crypto.randomUUID(),
        name: "redeem_code_used",
        source: "extension",
        data: { code: "ABCDEFGHJKMN" }
      }).success
    ).toBe(false);
  });

  it("builds lowercase underscore names the closed schema accepts", () => {
    expect(cosmeticName("Snow-Globe v2")).toBe("snow_globe_v2");

    for (const data of [
      { day: 24 },
      { cosmetic: "snow_globe_v2" }
    ]) {
      const name = "day" in data ? "advent_door_opened" : "cosmetic_enabled";
      expect(
        eventSchema.safeParse({
          id: crypto.randomUUID(),
          name,
          source: "extension",
          data
        }).success
      ).toBe(true);
    }

    expect(
      eventSchema.safeParse({
        id: crypto.randomUUID(),
        name: "advent_door_opened",
        source: "extension",
        data: { day: 25 }
      }).success
    ).toBe(false);
    expect(
      eventSchema.safeParse({
        id: crypto.randomUUID(),
        name: "cosmetic_enabled",
        source: "extension",
        data: { cosmetic: "Bad Name" }
      }).success
    ).toBe(false);
  });
});