import { describe, expect, it } from "vitest";
import { readEquippedPackages } from "@/lib/cosmetics/equipped-packages";
import { packageCss } from "@nowly/shared/cosmetic-packages";

const pack = (id: string, library = 1, files: Record<string, string> = {}) => ({
  manifest: {
    id,
    type: "cosmetic",
    slot: "style",
    library
  },
  files
});

describe("equipped packages", () => {
  it("keeps valid, supported, equipped packages only", () => {
    const stored = {
      cosmeticPackages: {
        a: pack("a"),
        future: pack("future", 2),
        broken: {
          manifest: {}
        },
        idle: pack("idle"),
        liar: pack("other")
      },
      equippedPackages: ["missing", "future", "broken", "liar", "a"]
    };

    expect(readEquippedPackages(stored).map((item) => item.manifest.id)).toEqual(["a"]);
    expect(
      readEquippedPackages({
        cosmeticPackages: "x",
        equippedPackages: 3
      })
    ).toEqual([]);
  });

  it("adds the displayed decors only when asked", () => {
    const stored = {
      cosmeticPackages: {
        a: pack("a"),
        snow: pack("snow")
      },
      equippedPackages: ["a"],
      cosmeticDecors: ["snow", "a"]
    };
    expect(readEquippedPackages(stored).map((item) => item.manifest.id)).toEqual(["a"]);
    expect(readEquippedPackages(stored, { decors: true }).map((item) => item.manifest.id)).toEqual(["a", "snow"]);
  });

  it("inlines package assets and refuses a missing one", () => {
    const css = 'b { background: url("assets/dot.png") }';
    const full = readEquippedPackages({
      cosmeticPackages: {
        a: pack("a", 1, {
          "style.css": css,
          "assets/dot.png": "data:image/png;base64,AA=="
        })
      },
      equippedPackages: ["a"]
    })[0];

    expect(packageCss(full)).toBe('b { background: url("data:image/png;base64,AA==") }');
    expect(
      packageCss({
        ...full,
        files: { "style.css": css }
      })
    ).toBeNull();
  });
});