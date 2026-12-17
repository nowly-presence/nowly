import { describe, expect, it } from "vitest";
import { withContributors } from "@/features/presence-submissions/submission-contributors";

const metadata = `${JSON.stringify(
  {
    name: "X",
    author: {
      name: "A",
      discord: "1"
    },
    color: "#fff"
  },
  null,
  2
)}\n`;

const parse = (text: string) =>
  JSON.parse(text) as {
    contributors?: unknown[];
    author: unknown;
  };

describe("withContributors", () => {
  it("adds the proposer after the author and keeps the repository contributors", () => {
    const result = withContributors(
      metadata,
      [
        {
          name: "gh",
          github: "gh"
        }
      ],
      {
        name: "B",
        discord: "2"
      }
    );
    expect(parse(result).contributors).toEqual([
      {
        name: "gh",
        github: "gh"
      },
      {
        name: "B",
        discord: "2"
      }
    ]);
    expect(Object.keys(parse(result))).toEqual(["name", "author", "contributors", "color"]);
  });

  it("does not add the same proposer twice", () => {
    const result = withContributors(
      metadata,
      [
        {
          name: "B",
          discord: "2"
        }
      ],
      {
        name: "B2",
        discord: "2"
      }
    );
    expect(parse(result).contributors).toHaveLength(1);
  });

  it("leaves the file untouched without contributors", () => {
    expect(withContributors(metadata, [], null)).toBe(metadata);
  });
});