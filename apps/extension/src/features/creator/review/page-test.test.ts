import { describe, expect, it } from "vitest";
import type { CreatorDraft, CreatorPage } from "@nowly/presence-creator/creator-types";
import { pagePasses, testableUrl, testReport } from "@/features/creator/review/page-test";

const page = (mode: CreatorPage["match"]["mode"], path: string, variables: CreatorPage["variables"] = []) =>
  ({
    id: path || mode,
    name: path || mode,
    match: {
      mode,
      path,
      extraPaths: []
    },
    variables
  }) as unknown as CreatorPage;

const draft = (pages: CreatorPage[], test?: CreatorDraft["test"]) =>
  ({
    domains: ["example.com"],
    pages,
    test
  }) as unknown as CreatorDraft;

describe("page test", () => {
  it("opens only addresses without a variable part", () => {
    expect(testableUrl(draft([]), page("equals", "/about"))).toBe("https://example.com/about");
    expect(testableUrl(draft([]), page("any", ""))).toBe("https://example.com/");
    expect(testableUrl(draft([]), page("regex", "^/watch/\\d+$"))).toBeUndefined();
    expect(testableUrl(draft([]), page("contains", "watch"))).toBeUndefined();
  });

  it("passes on the right address with at least one element read", () => {
    const target = page("equals", "/about", [
      {
        id: "v",
        name: "title",
        source: {
          kind: "element",
          selector: "h1",
          read: "text"
        }
      }
    ]);
    const read = (url: string, value?: string) =>
      pagePasses(draft([target]), target, {
        url,
        values: [
          {
            variableId: "v",
            value
          }
        ]
      });
    expect(read("https://www.example.com/about", "Hi")).toBe(true);
    expect(read("https://www.example.com/about")).toBe(false);
    expect(read("https://www.example.com/login", "Hi")).toBe(false);
    expect(read("https://other.com/about", "Hi")).toBe(false);
  });

  it("reports nothing before a run and a status per page after", () => {
    const pages = [
      page("equals", "/a"),
      page("equals", "/b"),
      page("regex", "c")
    ];
    expect(testReport(draft(pages))).toBeUndefined();
    expect(
      testReport(
        draft(pages, {
          runs: 1,
          pages: { "/a": "passed" }
        })
      )?.pages.map((entry) => entry.status)
    ).toEqual(["passed", "untested", "manual"]);
  });
});