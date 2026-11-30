import { describe, expect, it } from "vitest";
import { cosmeticPackageSchema } from "@nowly/shared/cosmetic-packages";
import { isCrashing, markHealthy, markStarted, MAX_UNFINISHED_STARTS, readStarts } from "@/lib/cosmetics/crash-guard";

const pack = (script: string) =>
  cosmeticPackageSchema.parse({
    manifest: {
      id: "loop",
      type: "cosmetic",
      slot: "companion",
      library: 1
    },
    files: { "script.js": script }
  });

describe("crash guard", () => {
  it("skips a package that never finished starting, until it changes", () => {
    const frozen = pack("for (;;) {}");
    let starts = readStarts(undefined);

    for (let count = 0; count < MAX_UNFINISHED_STARTS; count += 1) starts = markStarted(starts, [frozen]);

    expect(isCrashing(starts, frozen)).toBe(true);
    expect(isCrashing(starts, pack("cosmetic.frame(() => {});"))).toBe(false);
  });

  it("forgets a package once it ran fine", () => {
    const fine = pack("cosmetic.frame(() => {});");
    const starts = markHealthy(markStarted(markStarted(readStarts({ junk: "x" }), [fine]), [fine]), [fine]);
    expect(starts).toEqual({});
  });
});