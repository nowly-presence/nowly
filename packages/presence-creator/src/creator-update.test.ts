import { describe, expect, it } from "vitest";
import { findUpdateDraft, updateDraft } from "./creator-draft";
import { creatorDefinition } from "./creator-export";
import { sampleCreatorDraft } from "./creator-fixtures";
import type { CreatorDraft, SubmissionStatus } from "./creator-types";
import { validateDraft } from "./creator-validation";

const SLUG = "example-tube";
const published = creatorDefinition(sampleCreatorDraft());
const assets = { thumbnailRightsConfirmed: true };

const draft = (overrides: Partial<CreatorDraft>): CreatorDraft => ({
  ...sampleCreatorDraft(),
  baseRevision: 3,
  ...overrides
});

const submitted = (status: SubmissionStatus) => ({
  id: "submission",
  status,
  updatedAt: 1
});

describe("updating a published presence", () => {
  it("starts a new draft from the published definition", () => {
    const next = updateDraft(published, 3, assets, 42);

    expect(next).toMatchObject({
      name: published.name,
      pages: published.pages,
      author: published.author,
      baseRevision: 3,
      step: "review",
      createdAt: 42,
      updatedAt: 42,
      assets
    });
    expect(next.id).not.toBe(published.id);
    expect(next.submission).toBeUndefined();
  });

  it("reuses an unpublished draft of the same revision only", () => {
    const open = draft({
      id: "open",
      submission: submitted("changes_requested")
    });
    const others = [
      draft({
        id: "outdated",
        baseRevision: 2
      }),
      draft({
        id: "done",
        submission: submitted("published")
      }),
      draft({
        id: "creation",
        baseRevision: undefined
      })
    ];

    expect(findUpdateDraft([...others, open], SLUG, 3)).toBe(open);
    expect(findUpdateDraft(others, SLUG, 3)).toBeUndefined();
  });

  it("accepts its own name but not for a new presence", () => {
    const taken = new Set([SLUG]);
    const codes = (value: CreatorDraft) => validateDraft(value, taken).map((issue) => issue.code);

    expect(codes(draft({}))).not.toContain("nameTaken");
    expect(codes(draft({ baseRevision: undefined }))).toContain("nameTaken");
  });

  it("does not put the base revision in the definition", () => {
    expect(creatorDefinition(draft({}))).not.toHaveProperty("baseRevision");
  });
});