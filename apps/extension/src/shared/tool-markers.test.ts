import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CREATOR_TOOLS } from "@nowly/presence-creator/creator-tools";
import { describe, expect, it } from "vitest";

const SOURCE_ROOT = join(__dirname, "..");
const MARKER = /<Tool\s+name="([^"]+)"/g;

const sourceFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) return sourceFiles(path);

    return entry.name.endsWith(".tsx") ? [path] : [];
  });

describe("Tool markers", () => {
  it("only name tools that exist in the registry", () => {
    const known = new Set(CREATOR_TOOLS.map((tool) => tool.name));
    const used = sourceFiles(SOURCE_ROOT).flatMap((file) => [...readFileSync(file, "utf8").matchAll(MARKER)].map((match) => match[1]));

    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((name) => !known.has(name))).toEqual([]);
  });
});