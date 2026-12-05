import { describe, expect, it } from "vitest";
import { flagEnabled } from "@nowly/shared/feature-flags";
import { parseStoredFlags } from "@/shared/feature-flags";

describe("feature flags", () => {
  it("hides at 0 or unknown, shows at 100", () => {
    expect(flagEnabled("seed", "f_abcd1234", 0)).toBe(false);
    expect(flagEnabled("seed", "f_abcd1234", undefined)).toBe(false);
    expect(flagEnabled("seed", "f_abcd1234", 100)).toBe(true);
  });

  it("reaches about the asked share of installs, stable per install", () => {
    const seeds = Array.from({ length: 2000 }, (_, index) => `install-${index}`);
    const on = seeds.filter((seed) => flagEnabled(seed, "f_abcd1234", 25)).length;

    expect(on).toBeGreaterThan(400);
    expect(on).toBeLessThan(600);
    expect(flagEnabled("install-1", "f_abcd1234", 25)).toBe(flagEnabled("install-1", "f_abcd1234", 25));
  });

  it("only accepts opaque ids from storage", () => {
    expect(
      parseStoredFlags({
        apiBaseUrl: "x",
        flags: { f_abcd1234: 10 }
      })?.flags
    ).toEqual({ f_abcd1234: 10 });
    expect(
      parseStoredFlags({
        apiBaseUrl: "x",
        flags: { "new calendar": 10 }
      })
    ).toBeNull();
  });
});