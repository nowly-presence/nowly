import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { assembleCosmetic, findCosmetics } from "../../scripts/assemble-cosmetic";

const source = (files: Record<string, string>) => {
  const dir = mkdtempSync(join(tmpdir(), "nowly-cosmetic-"));

  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), content);
  }

  return dir;
};

const manifest = JSON.stringify({
  id: "demo",
  type: "cosmetic",
  slot: "style",
  library: 1
});

describe("assemble cosmetic", () => {
  it("bundles the script so it runs with the cosmetic global only", async () => {
    const built = await assembleCosmetic(
      source({
        "cosmetic.json": manifest,
        "script.ts": 'const label: string = "hi"; cosmetic.shared.label = label;',
        "assets/dot.png": "x"
      })
    );

    const shared: Record<string, unknown> = {};
    new Function("cosmetic", built.files["script.js"])({ shared });

    expect(shared.label).toBe("hi");
    expect(built.files["assets/dot.png"]).toBe("data:image/png;base64,eA==");
  });

  it("rejects CSS that leaves the package", async () => {
    await expect(
      assembleCosmetic(
        source({
          "cosmetic.json": manifest,
          "style.css": "b{background:url(https://evil.test)}"
        })
      )
    ).rejects.toThrow();
  });

  it("finds packages sorted by category, as on the storage domain", () => {
    const root = source({
      "themes/2026_12_20_retro/cosmetic.json": manifest,
      "companions/2026_12_24_dragon/cosmetic.json": manifest,
      "themes/notes/readme.txt": "x"
    });

    expect(findCosmetics(root)).toEqual([
      join(root, "companions", "2026_12_24_dragon"),
      join(root, "themes", "2026_12_20_retro")
    ]);
  });

  it("carries the variants of the kit manifest into the package", async () => {
    const variants = [
      {
        id: "rose",
        name: { en: "Rose" },
        color: "#e0527a",
        variables: { "--primary": "#e0527a" }
      }
    ];
    const built = await assembleCosmetic(source({ "cosmetic.json": JSON.stringify({ ...JSON.parse(manifest), variants }) }));

    expect(built.manifest.variants).toEqual(variants);
  });
});