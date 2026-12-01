import { describe, expect, it } from "vitest";
import { buildCreatorPresence, isCreatorSlug } from "@/shared/creator/creator-presence";
import { sampleCreatorDraft } from "@nowly/presence-creator/creator-fixtures";

describe("buildCreatorPresence", () => {
  const draft = {
    ...sampleCreatorDraft(),
    id: "0a1b2c3d",
    updatedAt: 42
  };

  it("builds a local presence that carries no image data, author or code", () => {
    const presence = buildCreatorPresence(draft, {});

    expect(isCreatorSlug(presence.metadata.slug)).toBe(true);
    expect(presence).toMatchObject({
      source: "creator",
      enabled: true,
      release: {
        slug: "local-0a1b2c3d",
        version: "42",
        bundle: "",
        signature: ""
      },
      metadata: {
        name: "Example Tube",
        url: ["example.com"],
        version: null
      },
      creator: {
        draftId: "0a1b2c3d",
        updatedAt: 42
      }
    });
    expect(presence.metadata.settings).toHaveProperty("showButtons");
    expect(presence.metadata.locales).toHaveProperty("fr-FR");
    expect(JSON.stringify(presence)).not.toContain("data:");
    expect(presence.creator?.draft.author.name).toBe("");
    expect(presence.creator?.draft.pages[0].variables[0].sample).toBeUndefined();
  });

  it("keeps the enabled state and install date", () => {
    const first = buildCreatorPresence(draft, {});
    const next = buildCreatorPresence(
      draft,
      {},
      {
        ...first,
        enabled: false,
        installedAt: 7
      }
    );

    expect(next).toMatchObject({
      enabled: false,
      installedAt: 7
    });
  });
});