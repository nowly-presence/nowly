import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SERVER_ONLY_NAMESPACES } from "./client-messages";

const root = join(__dirname, "..");
const sourceRoots = ["app", "components", "features", "lib", "../../packages/ui/src"];

const sources = sourceRoots.flatMap((dir) =>
  readdirSync(join(root, dir), {
    recursive: true,
    encoding: "utf8"
  })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => readFileSync(join(root, dir, file), "utf8"))
);

describe("client messages", () => {
  it("keeps every namespace read through useTranslations", () => {
    const used = sources.flatMap((source) => [...source.matchAll(/useTranslations\(\s*["'`]([\w-]+)/g)].map((match) => match[1]));

    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((namespace) => SERVER_ONLY_NAMESPACES.includes(namespace!))).toEqual([]);
  });
});