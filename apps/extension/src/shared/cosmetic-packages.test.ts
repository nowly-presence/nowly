import { describe, expect, it } from "vitest";
import { COSMETIC_PACKAGE_MAX_BYTES, cosmeticPackageSchema, isSafeCosmeticCss } from "@nowly/shared/cosmetic-packages";

const manifest = {
  id: "theme-retro",
  type: "cosmetic",
  slot: "theme",
  library: 1
};

const parse = (value: unknown) => cosmeticPackageSchema.safeParse(value).success;

describe("cosmetic packages", () => {
  it("fills the manifest defaults", () => {
    expect(
      cosmeticPackageSchema.parse({
        manifest,
        files: {}
      }).manifest
    ).toMatchObject({
      layer: "front",
      order: 500,
      variables: []
    });
  });

  it("rejects a cosmetic without a slot, unknown keys, odd paths and heavy packages", () => {
    expect(
      parse({
        manifest: {
          ...manifest,
          slot: undefined
        },
        files: {}
      })
    ).toBe(false);
    expect(
      parse({
        manifest: {
          ...manifest,
          extra: 1
        },
        files: {}
      })
    ).toBe(false);
    expect(
      parse({
        manifest,
        files: { "../secret": "x" }
      })
    ).toBe(false);
    expect(
      parse({
        manifest,
        files: { "script.js": "x".repeat(COSMETIC_PACKAGE_MAX_BYTES + 1) }
      })
    ).toBe(false);
    expect(
      parse({
        manifest,
        files: { "style.css": "@import 'x';" }
      })
    ).toBe(false);
  });

  it("accepts only base64 images in assets and the preview", () => {
    const image = "data:image/png;base64,iVBORw0KGgo=";
    expect(
      parse({
        manifest,
        files: {
          "assets/snow.png": image,
          "preview.png": image
        }
      })
    ).toBe(true);

    for (const value of [
      "https://evil.test/a.png",
      'data:image/png;base64,AAAA") } * { color: red',
      "data:image/svg+xml;base64,AAAA",
      "data:text/html;base64,AAAA"
    ]) {
      expect(
        parse({
          manifest,
          files: { "assets/snow.png": value }
        })
      ).toBe(false);
      expect(
        parse({
          manifest,
          files: { "preview.png": value }
        })
      ).toBe(false);
    }
  });

  it("keeps CSS inside the package", () => {
    expect(isSafeCosmeticCss(':root { --a: #fff } b { background: url("assets/snow.png") }')).toBe(true);
    expect(isSafeCosmeticCss('[data-cosmetic="logo"] { filter: url("#cos-neon") }')).toBe(true);
    expect(isSafeCosmeticCss('[data-cosmetic="logo"] { filter: url("#cos-neon-evil.test/x") }')).toBe(false);

    for (const css of [
      '@IMPORT "https://evil.test/a.css";',
      "b { background: url(https://evil.test/a.png) }",
      "b { background: URL( '//evil.test/a.png' ) }",
      "b { background: \\75rl(https://evil.test) }",
      'b { background: image-set("https://evil.test/a.png" 1x) }',
      'b { background: image("https://evil.test/a.png") }',
      'b { background: src("https://evil.test/a.png") }',
      "@namespace svg url(x);"
    ])
      expect(isSafeCosmeticCss(css)).toBe(false);
  });
});