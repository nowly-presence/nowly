import { describe, expect, it } from "vitest";
import { explainDefinition, PAGES_MAX } from "./creator-schema";
import { sampleCreatorDraft } from "./creator-fixtures";

describe("explainDefinition", () => {
  it("names the field and the limit", () => {
    const base = JSON.parse(JSON.stringify(sampleCreatorDraft()));
    base.pages = Array.from({ length: PAGES_MAX + 1 }, (_, i) => ({
      ...base.pages[0],
      id: `p${i}`
    }));

    expect(explainDefinition(base)).toContainEqual(
      expect.objectContaining({
        field: "pages",
        reason: "tooMany",
        limit: PAGES_MAX
      })
    );
  });
});