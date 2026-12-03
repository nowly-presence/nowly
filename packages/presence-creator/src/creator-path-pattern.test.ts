import { describe, expect, it } from "vitest";
import { isCatchAllPage, matchesPage, matchesPath } from "./creator-activity";
import { generatePresenceSource } from "./creator-codegen";
import { createPage, createVariable, addVariable } from "./creator-draft";
import { sampleCreatorDraft } from "./creator-fixtures";
import { isValidPathPattern, suggestPathPattern } from "./creator-path-pattern";
import type { CreatorMatchMode, CreatorPage } from "./creator-types";
import { validateDraft } from "./creator-validation";

const pageWith = (mode: CreatorMatchMode, path: string, extraPaths: string[] = []): CreatorPage => ({
  ...createPage("Page", path),
  match: { mode, path, extraPaths }
});

const generatedCheck = (page: CreatorPage): ((pathname: string) => boolean) => {
  const source = generatePresenceSource({
    ...sampleCreatorDraft(),
    pages: [page]
  });
  const line = source.split("\n").find((entry) => entry.startsWith("  if (") && entry.endsWith(") {") && !entry.includes("currentPath"));
  const expression = line?.slice("  if (".length, -") {".length) ?? "false";
  return new Function("pathname", `return ${expression}`) as (pathname: string) => boolean;
};

describe("page address pattern mode", () => {
  it("matches one segment for a hole", () => {
    expect(matchesPath("pattern", "/movie/[id]", "/movie/42")).toBe(true);
    expect(matchesPath("pattern", "/movie/[id]", "/movie/42/")).toBe(true);
    expect(matchesPath("pattern", "/movie/[id]", "/movie/42/cast")).toBe(false);
    expect(matchesPath("pattern", "/movie/[id]", "/movie/")).toBe(false);
    expect(matchesPath("pattern", "/movie/[id]", "/Movie/42")).toBe(false);
  });

  it("matches two segments and a rest hole", () => {
    expect(matchesPath("pattern", "/movie/[id]/[id2]", "/movie/1/2")).toBe(true);
    expect(matchesPath("pattern", "/movie/[id]/[id2]", "/movie/1")).toBe(false);
    expect(matchesPath("pattern", "/movie/[id]/[...rest]", "/movie/1")).toBe(false);
    expect(matchesPath("pattern", "/movie/[id]/[...rest]", "/movie/1/a")).toBe(true);
    expect(matchesPath("pattern", "/movie/[id]/[...rest]", "/movie/1/a/b/c")).toBe(true);
  });

  it("tells a profile from its sub pages", () => {
    expect(matchesPath("pattern", "/user/[id]", "/user/ann/posts")).toBe(false);
    expect(matchesPath("pattern", "/user/[id]/posts", "/user/ann/posts")).toBe(true);
  });

  it("escapes literal characters and reads a missing leading slash", () => {
    expect(matchesPath("pattern", "a.b/[id]", "/a.b/1")).toBe(true);
    expect(matchesPath("pattern", "a.b/[id]", "/axb/1")).toBe(false);
  });

  it("validates hole names and rest position", () => {
    expect(isValidPathPattern("/a/[id_2]")).toBe(true);
    expect(isValidPathPattern("/a/[my-id]")).toBe(false);
    expect(isValidPathPattern("/a/[...rest]/b")).toBe(false);
    expect(isValidPathPattern("/a/[]")).toBe(false);
  });

  it("works with extra paths", () => {
    const page = pageWith("pattern", "/movie/[id]", ["/tv/[id]"]);
    expect(matchesPage(page, "/tv/9")).toBe(true);
    expect(matchesPage(page, "/tv/9/x")).toBe(false);
  });
});

describe("page address regex mode", () => {
  it("is case insensitive and tests the pathname", () => {
    expect(matchesPath("regex", "^/movie/\\d+$", "/MOVIE/42")).toBe(true);
    expect(matchesPath("regex", "^/movie/\\d+$", "/movie/x")).toBe(false);
  });

  it("never matches an invalid expression and is reported", () => {
    expect(matchesPath("regex", "(", "/a")).toBe(false);
    const draft = {
      ...sampleCreatorDraft(),
      pages: [pageWith("regex", "(")]
    };
    expect(validateDraft(draft).some((issue) => issue.code === "pageAddressInvalid")).toBe(true);
    const patternDraft = {
      ...sampleCreatorDraft(),
      pages: [pageWith("pattern", "/a/[x-y]")]
    };
    expect(validateDraft(patternDraft).some((issue) => issue.code === "pageAddressInvalid")).toBe(true);
  });
});

describe("generated code equals the preview", () => {
  const paths = [
    "/",
    "/movie",
    "/movie/",
    "/movie/42",
    "/movie/42/",
    "/movie/42/cast",
    "/movie/42/cast/x",
    "/Movie/42",
    "/user/ann",
    "/user/ann/posts",
    "/tv/9"
  ];
  const pages: CreatorPage[] = [
    pageWith("pattern", "/movie/[id]"),
    pageWith("pattern", "movie/[id]/[...rest]", ["/user/[id]"]),
    pageWith("pattern", "/movie/[id]/[id2]"),
    pageWith("pattern", "/"),
    pageWith("regex", "^/movie/[0-9]+/?$", ["/USER/[a-z]+$"]),
    pageWith("regex", "(")
  ];

  it.each(pages.map((page) => [page.match.mode + " " + page.match.path, page] as const))("%s", (_, page) => {
    const generated = generatedCheck(page);

    for (const pathname of paths) expect(generated(pathname), pathname).toBe(matchesPage(page, pathname));
  });
});

describe("catch-all analysis", () => {
  it("detects patterns and expressions that match everything", () => {
    expect(isCatchAllPage(pageWith("regex", ".*"))).toBe(true);
    expect(isCatchAllPage(pageWith("regex", "^/movie"))).toBe(false);
    expect(isCatchAllPage(pageWith("pattern", "/[...rest]"))).toBe(false);
    expect(isCatchAllPage(pageWith("any", ""))).toBe(true);
  });
});

describe("use the current page", () => {
  it("turns identifier looking segments into holes", () => {
    expect(suggestPathPattern("/movie/12345/cast")).toEqual({
      pattern: "/movie/[id]/cast",
      holes: 1
    });
    expect(suggestPathPattern("/watch/dQw4w9WgXcQ")).toEqual({
      pattern: "/watch/[id]",
      holes: 1
    });
    expect(suggestPathPattern("/u/123e4567-e89b-12d3-a456-426614174000/c/77")).toEqual({
      pattern: "/u/[id]/c/[id2]",
      holes: 2
    });
    expect(suggestPathPattern("/international/the-matrix")).toEqual({
      pattern: "/international/the-matrix",
      holes: 0
    });
  });
});

describe("url source", () => {
  it("reads the full address in the generated code", () => {
    const draft = sampleCreatorDraft();
    const [page] = draft.pages;
    const { page: withUrl, variable } = addVariable(page, createVariable("url", { kind: "url" }));
    const source = generatePresenceSource({
      ...draft,
      pages: [withUrl]
    });
    expect(variable.name).toBe("url");
    expect(source).toContain("const readPageUrl = (): string => window.location.href");
    expect(source).toContain("readPageUrl()");
  });
});