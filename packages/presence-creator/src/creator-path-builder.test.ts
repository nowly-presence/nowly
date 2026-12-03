import { describe, expect, it } from "vitest";
import { buildPathRegex, parsePathRegex, defaultPartRules, pathParts, regexMatchesPath } from "./creator-path-builder";

describe("path regex builder", () => {
  it("builds from a numeric detail address", () => {
    const parts = pathParts("/movie/42");
    const source = buildPathRegex(parts, defaultPartRules(parts), true);

    expect(source).toBe("^/movie/[0-9]+/?$");
    expect(regexMatchesPath(source, "/movie/42")).toBe(true);
    expect(regexMatchesPath(source, "/movie/42/")).toBe(true);
    expect(regexMatchesPath(source, "/movie/abc")).toBe(false);
    expect(regexMatchesPath(source, "/movie/42/cast")).toBe(false);
  });

  it("leaves the end open and escapes literals", () => {
    const source = buildPathRegex(["a.b", "x"], ["exact", "text"], false);

    expect(source).toBe(String.raw`^/a\.b/[^/]+`);
    expect(regexMatchesPath(source, "/a.b/y/z")).toBe(true);
    expect(regexMatchesPath(source, "/aXb/y")).toBe(false);
  });

  it("handles the home page", () => {
    expect(buildPathRegex([], [], true)).toBe("^/$");
    expect(regexMatchesPath("^/$", "/")).toBe(true);
  });

  it("reads back what it built and refuses anything else", () => {
    for (const [parts, rules, end] of [
      [
        ["movie", "42"],
        ["exact", "number"],
        true
      ],
      [
        ["a.b", "x"],
        ["exact", "text"],
        false
      ],
      [
        [],
        [],
        true
      ]
    ] as const) {
      const source = buildPathRegex([...parts], [...rules], end);
      const parsed = parsePathRegex(source);

      expect(parsed && buildPathRegex(parsed.parts, parsed.rules, parsed.nothingAfter)).toBe(source);
    }

    expect(parsePathRegex("^/(a|b)/x$")).toBeNull();
    expect(parsePathRegex("/movie")).toBeNull();
  });
});