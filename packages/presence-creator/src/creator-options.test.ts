import { describe, expect, it } from "vitest";
import { buildPreviewActivity } from "./creator-activity";
import { generatePresenceSource, generateSettingsSource } from "./creator-codegen";
import { createCondition, createConditionAction } from "./creator-conditions";
import { addOption, createOption, optionProblem, optionSettings } from "./creator-options";
import { parseCreatorDefinition } from "./creator-schema";
import { sampleCreatorDraft } from "./creator-fixtures";
import { resolveCreatorActivity } from "./creator-runtime";
import type { CreatorDraft, CreatorOption } from "./creator-types";
import { validateDraft } from "./creator-validation";

const labelled = (option: CreatorOption, label: string): CreatorOption => ({
  ...option,
  label: {
    "en-US": label,
    "fr-FR": label
  },
  name: label
});

// An option "compact" (boolean) that hides the presence when on, on the first page.
const withOption = (): CreatorDraft => {
  const base = sampleCreatorDraft();
  const added = addOption(base, labelled(createOption("boolean"), "compact")).draft;
  const [watch, ...rest] = added.pages;
  const option = added.options[0];
  const rule = {
    ...createCondition(option.id),
    type: "boolean" as const,
    operator: "exists" as const,
    actions: [createConditionAction("hidePresence", watch)]
  };
  return {
    ...added,
    pages: [
      {
        ...watch,
        conditions: [rule]
      },
      ...rest
    ]
  };
};

const run = (draft: CreatorDraft, optionValues?: Record<string, boolean>) =>
  resolveCreatorActivity(
    draft,
    "/watch",
    {
      url: "https://example.com/watch",
      values: draft.pages[0].variables.map((variable) => ({
        variableId: variable.id,
        value: "x"
      }))
    },
    "en-US",
    {
      nowMs: 0,
      startedAtMs: 0,
      pageUrl: "https://example.com/watch",
      assets: {},
      showButtons: true,
      showBrowsing: false,
      optionValues
    }
  );

describe("options", () => {
  it("generates the setting and the rule", () => {
    const draft = withOption();
    const settings = generateSettingsSource(draft) ?? "";
    const source = generatePresenceSource(draft);

    expect(settings).toContain("compact: {");
    expect(settings).toContain('"type": "boolean"');
    expect(source).toContain('const compact = isEnabled(ctx.settings.compact) ? "true" : undefined');
    expect(source).toContain("const rule1Matches = Boolean(compact)");
    expect(validateDraft(draft).filter((issue) => issue.step === "options")).toEqual([]);
  });

  it("drops the declaration of an unused option", () => {
    const draft = { ...sampleCreatorDraft(), ...addOption(sampleCreatorDraft(), labelled(createOption("input"), "tag")).draft };

    expect(generatePresenceSource(draft)).not.toContain("const tag =");
  });

  it("preview follows the option value", () => {
    const draft = withOption();

    expect(run(draft)).not.toBeNull();
    expect(run(draft, { compact: true })).toBeNull();
    expect(
      buildPreviewActivity(
        draft,
        draft.pages[0],
        {
          url: "",
          values: []
        },
        "en-US",
        {
          nowMs: 0,
          startedAtMs: 0,
          pageUrl: ""
        }
      ).hidden
    ).toBe(false);
  });

  it("flags a bad select and a taken name", () => {
    const draft = withOption();
    const select = {
      ...labelled(createOption("select"), "mode"),
      id: "sel00001"
    };

    expect(optionProblem(draft, select)).toBe("choices");
    expect(
      optionProblem(draft, {
        ...labelled(createOption("boolean"), "compact"),
        id: "other001"
      })
    ).toBe("name");
    expect(optionSettings(draft).compact).toMatchObject({
      type: "boolean",
      default: false
    });
  });

  it("survives the server schema", () => {
    expect(parseCreatorDefinition(withOption())?.options).toHaveLength(1);
  });
});