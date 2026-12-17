import { describe, expect, it } from "vitest";
import { sampleCreatorDraft } from "@nowly/presence-creator/creator-fixtures";
import { creatorDefinition } from "@nowly/presence-creator/creator-export";
import { overlayPublishedMetadata } from "@/shared/creator/published-metadata";

const definition = creatorDefinition(sampleCreatorDraft());

describe("overlayPublishedMetadata", () => {
  it("takes texts from the published metadata", () => {
    const result = overlayPublishedMetadata(definition, {
      color: "#112233",
      description: { "en-US": "New" },
      features: {
        "en-US": ["A", "B"],
        "fr-FR": ["C", "D"]
      }
    });
    expect(result.color).toBe("#112233");
    expect(result.description).toEqual({ "en-US": "New" });
    expect(result.features).toEqual([
      {
        "en-US": "A",
        "fr-FR": "C"
      },
      {
        "en-US": "B",
        "fr-FR": "D"
      }
    ]);
  });

  it("keeps the definition when features are misaligned or metadata is invalid", () => {
    expect(
      overlayPublishedMetadata(definition, {
        features: {
          "en-US": ["A"],
          "fr-FR": []
        }
      }).features
    ).toEqual(definition.features);
    expect(overlayPublishedMetadata(definition, null)).toBe(definition);
  });
});