import { describe, expect, it } from "vitest";
import { expandHex } from "@/lib/scene/color";

describe("expandHex", () => {
  it("restores the long form that CSS minifiers shorten, so an alpha pair can be appended", () => {
    expect(`${expandHex("#fff")}66`).toBe("#ffffff66");
    expect(expandHex("#1a2b3c")).toBe("#1a2b3c");
    expect(expandHex("rgb(0 0 0)")).toBe("rgb(0 0 0)");
  });
});