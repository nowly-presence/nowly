import { describe, expect, it } from "vitest";
import { readEquippedPackages, withVariant } from "@/lib/cosmetics/equipped-packages";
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

  it("applies the chosen variant to the stylesheet and ignores unknown ids", () => {
    const base = {
      manifest: {
        id: "a",
        type: "cosmetic",
        slot: "theme",
        library: 1,
        variables: ["--primary"],
        variants: [
          {
            id: "rose",
            name: { en: "Rose" },
            color: "#e0527a",
            variables: {
              "--primary": "#e0527a",
              "--x": "#fff"
            }
          }
        ]
      },
      files: { "style.css": ":root{--primary:blue}" }
    };
    const stored = (choice: string) => ({
      cosmeticPackages: { a: base },
      equippedPackages: ["a"],
      cosmeticVariants: { a: choice }
    });

    expect(packageCss(readEquippedPackages(stored("rose"))[0])).toContain(":root:root:root{--primary:#e0527a;--x:#fff}");
    expect(packageCss(readEquippedPackages(stored("nope"))[0])).toBe(":root{--primary:blue}");
    expect(withVariant(readEquippedPackages(stored("nope"))[0], undefined).files["style.css"]).toBe(":root{--primary:blue}");
  });

  it("swaps the files a variant replaces and keeps the rest", () => {
    const png = "data:image/png;base64,AA==";
    const other = "data:image/png;base64,AQ==";
    const [pack] = readEquippedPackages({
      cosmeticPackages: {
        owl: {
          manifest: {
            id: "owl",
            type: "cosmetic",
            slot: "companion",
            library: 1,
            variants: [
              {
                id: "snowy",
                name: { en: "Snowy" },
                color: "#ffffff",
                variables: {},
                files: { "assets/owl.png": other }
              }
            ]
          },
          files: {
            "assets/owl.png": png,
            "assets/eye.png": png
          }
        }
      },
      equippedPackages: ["owl"],
      cosmeticVariants: { owl: "snowy" }
    });

    expect(pack.files).toEqual({
      "assets/owl.png": other,
      "assets/eye.png": png
    });
  });
});