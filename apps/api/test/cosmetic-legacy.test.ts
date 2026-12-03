import { describe, expect, it } from "vitest";
import { isLegacyVersion } from "@/features/cosmetics/client-version";

describe("isLegacyVersion", () => {
  it.each([
    [undefined, true],
    ["", true],
    ["nonsense", true],
    ["2.6.2", true],
    ["2.5.9", true],
    ["1.9.9", true],
    ["2.6.3", false],
    ["2.6.10", false],
    ["2.7.0", false],
    ["3.0.0", false]
  ])("%s -> %s", (header, legacy) => {
    expect(isLegacyVersion(header)).toBe(legacy);
  });
});