import ts from "typescript";
import { describe, expect, it } from "vitest";
import { buildPreviewActivity } from "./creator-activity";
import { generatePresenceSource } from "./creator-codegen";
import { derivedProblem, orderedVariables, resolveVariableValues } from "./creator-derived";
import { createDraft, createPage, createVariable, normalizeDraft } from "./creator-draft";
import { parseCreatorDefinition } from "./creator-schema";
import { applyTextSteps, createTextStep, TEXT_STEP_KINDS, TEXT_STEPS_MAX, textStepValid } from "./creator-text-steps";
import { textStepExpression, textStepHelper, textStepHelperSource } from "./creator-text-steps-code";
import type { CreatorDraft, CreatorTextStep } from "./creator-types";
import { validateDraft } from "./creator-validation";

const INPUTS: (string | undefined)[] = [
  undefined,
  "",
  "   ",
  "Naruto Shippuden - Episode 12 (Sub) - Crunchy",
  "  spaced   out   text here  ",
  "a-b-c",
  "1,284 views",
  "https://cdn.test/a.jpg?w=100",
  "Watching: Some Title",
  "ECOLE elEve Longue Phrase Qui Depasse",
  "no separator"
];

const STEP_CASES: CreatorTextStep[][] = [
  [
    {
      kind: "split",
      separator: " - ",
      index: 1
    }
  ],
  [
    {
      kind: "split",
      separator: " - ",
      index: 2
    }
  ],
  [
    {
      kind: "split",
      separator: " - ",
      index: -1
    }
  ],
  [
    {
      kind: "split",
      separator: "-",
      index: 3
    }
  ],
  [
    {
      kind: "split",
      separator: "-",
      index: 9
    }
  ],
  [
    {
      kind: "before",
      separator: " - "
    }
  ],
  [
    {
      kind: "after",
      separator: " - "
    }
  ],
  [
    {
      kind: "between",
      start: "(",
      end: ")"
    }
  ],
  [
    {
      kind: "between",
      start: "Episode ",
      end: " "
    }
  ],
  [
    {
      kind: "replace",
      find: "a",
      with: "o"
    }
  ],
  [
    {
      kind: "replace",
      find: "-",
      with: ""
    }
  ],
  [
    {
      kind: "removePrefix",
      text: "Watching:"
    }
  ],
  [
    {
      kind: "removeSuffix",
      text: "Crunchy"
    }
  ],
  [
    {
      kind: "removeSuffix",
      text: "views"
    }
  ],
  [
    {
      kind: "regex",
      pattern: "episode (\\d+)"
    }
  ],
  [
    {
      kind: "regex",
      pattern: "\\d+"
    }
  ],
  [
    {
      kind: "regex",
      pattern: "(zzz)"
    }
  ],
  [{ kind: "trim" }],
  [{ kind: "collapseSpaces" }],
  [{ kind: "lowercase" }],
  [{ kind: "uppercase" }],
  [{ kind: "capitalize" }],
  [{ kind: "digits" }],
  [
    {
      kind: "truncate",
      count: 10
    }
  ],
  [
    {
      kind: "truncate",
      count: 1
    }
  ],
  [
    {
      kind: "truncate",
      count: 100
    }
  ],
  [
    {
      kind: "firstWords",
      count: 2
    }
  ],
  [
    {
      kind: "fallback",
      text: "Unknown"
    }
  ],
  [
    {
      kind: "split",
      separator: " - ",
      index: 1
    },
    { kind: "uppercase" },
    {
      kind: "truncate",
      count: 8
    }
  ],
  [
    {
      kind: "after",
      separator: "Episode "
    },
    { kind: "digits" },
    {
      kind: "fallback",
      text: "0"
    }
  ],
  [
    {
      kind: "between",
      start: "(",
      end: ")"
    },
    {
      kind: "fallback",
      text: "none"
    },
    { kind: "capitalize" }
  ],
  [
    {
      kind: "replace",
      find: "x",
      with: "y"
    },
    {
      kind: "replace",
      find: "",
      with: "y"
    }
  ]
];

const evaluate = (steps: CreatorTextStep[], input: string | undefined, httpsOnly = false): string | undefined => {
  const helpers = textStepHelperSource([...steps.map(textStepHelper), ...(httpsOnly ? ["https" as const] : [])]).join("\n");
  const code = ts.transpileModule(`${helpers}\nconst run = (input: string | undefined) => ${textStepExpression(steps, "input", httpsOnly)}`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 }
  }).outputText;
  return new Function(`${code}\nreturn run`)()(input);
};

describe("text steps", () => {
  it("gives the same result in the preview and in the generated expression", () => {
    for (const steps of STEP_CASES)
      for (const input of INPUTS) expect(evaluate(steps, input), JSON.stringify({ steps, input })).toBe(applyTextSteps(input, steps));
  });

  it("covers every step kind", () => {
    const covered = new Set(STEP_CASES.flat().map((step) => step.kind));
    expect(TEXT_STEP_KINDS.filter((kind) => !covered.has(kind))).toEqual([]);
    expect(TEXT_STEP_KINDS.every((kind) => createTextStep(kind).kind === kind)).toBe(true);
  });

  it("returns the expected values", () => {
    const title = "Naruto Shippuden - Episode 12 (Sub) - Crunchy";
    expect(
      applyTextSteps(title, [
        {
          kind: "split",
          separator: " - ",
          index: 1
        }
      ])
    ).toBe("Naruto Shippuden");
    expect(
      applyTextSteps(title, [
        {
          kind: "split",
          separator: " - ",
          index: -1
        }
      ])
    ).toBe("Crunchy");
    expect(
      applyTextSteps(title, [
        {
          kind: "between",
          start: "(",
          end: ")"
        }
      ])
    ).toBe("Sub");
    expect(
      applyTextSteps(title, [
        {
          kind: "regex",
          pattern: "episode (\\d+)"
        }
      ])
    ).toBe("12");
    expect(
      applyTextSteps(title, [
        {
          kind: "truncate",
          count: 10
        }
      ])
    ).toBe("Naruto Sh…");
    expect(
      applyTextSteps(title, [
        {
          kind: "firstWords",
          count: 2
        }
      ])
    ).toBe("Naruto Shippuden");
    expect(
      applyTextSteps(undefined, [
        {
          kind: "fallback",
          text: "Unknown"
        }
      ])
    ).toBe("Unknown");
    expect(applyTextSteps(undefined, [{ kind: "uppercase" }])).toBeUndefined();
    expect(
      applyTextSteps("x", [
        {
          kind: "regex",
          pattern: "("
        }
      ])
    ).toBe("x");
  });

  it("flags empty separators and invalid patterns", () => {
    expect(
      textStepValid({
        kind: "split",
        separator: "",
        index: 1
      })
    ).toBe(false);
    expect(
      textStepValid({
        kind: "split",
        separator: "-",
        index: 0
      })
    ).toBe(false);
    expect(
      textStepValid({
        kind: "regex",
        pattern: "("
      })
    ).toBe(false);
    expect(
      textStepValid({
        kind: "truncate",
        count: 0
      })
    ).toBe(false);
    expect(textStepValid({ kind: "trim" })).toBe(true);
  });
});

const derivedDraft = (): CreatorDraft => {
  const title = createVariable("title", { kind: "tabTitle" }, "Naruto - Episode 12");
  const name = createVariable("showName", {
    kind: "derived",
    from: title.id,
    steps: [
      {
        kind: "split",
        separator: " - ",
        index: 1
      },
      { kind: "uppercase" }
    ]
  });
  const page = {
    ...createPage("Watch", "/watch"),
    variables: [name, title],
    details: { "en-US": "{showName}" }
  };
  return {
    ...createDraft("en-US", "example.com", 0),
    name: "Derived",
    locales: ["en-US"],
    pages: [page]
  };
};

describe("derived variables", () => {
  it("orders the source first and generates inline helpers", () => {
    const draft = derivedDraft();
    expect(orderedVariables(draft.pages[0]).map((variable) => variable.name)).toEqual(["title", "showName"]);

    const source = generatePresenceSource(draft);
    expect(source).toContain('const showName = textStepUpper(textStepSplit(title, " - ", 1))');
    expect(source.indexOf("const title =")).toBeLessThan(source.indexOf("const showName ="));
    expect(source).toContain("const textStepSplit = ");
    expect(source).not.toContain("const textStepBefore = ");
  });

  it("feeds the preview like any variable", () => {
    const draft = derivedDraft();
    const page = draft.pages[0];
    const extraction = {
      url: "https://example.com/watch",
      values: [
        {
          variableId: page.variables[1].id,
          value: "Naruto - Episode 12"
        }
      ]
    };
    const preview = buildPreviewActivity(draft, page, extraction, "en-US", {
      nowMs: 0,
      startedAtMs: 0,
      pageUrl: "https://example.com/watch"
    });
    expect(preview.activity.details).toBe("NARUTO");
    expect(resolveVariableValues(page, (variable) => variable.sample).showName).toBe("NARUTO");
  });

  it("reports missing sources, cycles, depth and invalid steps", () => {
    const draft = derivedDraft();
    const [name, title] = draft.pages[0].variables;
    const page = draft.pages[0];
    const withPage = (variables: typeof page.variables) => ({
      ...draft,
      pages: [{ ...page, variables }]
    });
    const codes = (target: CreatorDraft) => validateDraft(target).filter((issue) => issue.code === "pageVariableInvalid");

    expect(codes(draft)).toEqual([]);
    expect(codes(withPage([name]))).toHaveLength(1);

    const a = {
      ...name,
      id: "aaaaaaaa",
      name: "a",
      source: {
        kind: "derived" as const,
        from: "bbbbbbbb",
        steps: []
      }
    };
    const b = {
      ...name,
      id: "bbbbbbbb",
      name: "b",
      source: {
        kind: "derived" as const,
        from: "aaaaaaaa",
        steps: []
      }
    };
    expect(
      derivedProblem(
        {
          ...page,
          variables: [a, b]
        },
        a
      )
    ).toBe("cycle");
    expect(
      resolveVariableValues(
        {
          ...page,
          variables: [a, b]
        },
        () => "x"
      )
    ).toEqual({
      a: undefined,
      b: undefined
    });

    const chain = Array.from({ length: 6 }, (_, index) => ({
      ...name,
      id: `chain00${index}`,
      name: `chain${index}`,
      source: {
        kind: "derived" as const,
        from: index === 0 ? title.id : `chain00${index - 1}`,
        steps: []
      }
    }));
    expect(
      derivedProblem(
        {
          ...page,
          variables: [title, ...chain]
        },
        chain[5]
      )
    ).toBe("depth");

    const broken = {
      ...name,
      source: {
        kind: "derived" as const,
        from: title.id,
        steps: [
          {
            kind: "split" as const,
            separator: "",
            index: 1
          }
        ]
      }
    };
    expect(derivedProblem(withPage([broken, title]).pages[0], broken)).toBe("steps");
    expect(generatePresenceSource(withPage([broken, title]))).toContain("const showName = title");
  });

  it("derives image variables from image sources and checks https", () => {
    const image = createVariable(
      "poster",
      {
        kind: "meta",
        property: "og:image"
      },
      "http://cdn.test/a.jpg"
    );
    const big = createVariable("posterBig", {
      kind: "derived",
      from: image.id,
      steps: [
        {
          kind: "replace",
          find: "a.jpg",
          with: "b.jpg"
        }
      ]
    });
    const page = {
      ...createPage("Watch", "/watch"),
      variables: [image, big]
    };
    expect(resolveVariableValues(page, () => "https://cdn.test/a.jpg").posterBig).toBe("https://cdn.test/b.jpg");
    expect(resolveVariableValues(page, () => "http://cdn.test/a.jpg").posterBig).toBeUndefined();
    expect(
      evaluate(
        [
          {
            kind: "replace",
            find: "a",
            with: "b"
          }
        ],
        "http://x/a",
        true
      )
    ).toBeUndefined();
  });

  it("round-trips through the strict schema and rejects oversized lists", () => {
    const draft = derivedDraft();
    const parsed = parseCreatorDefinition(JSON.parse(JSON.stringify(normalizeDraft(draft))));
    expect(parsed?.pages[0].variables[0].source).toEqual(draft.pages[0].variables[0].source);

    const long = {
      ...draft.pages[0].variables[0],
      source: {
        kind: "derived",
        from: "x",
        steps: Array.from({ length: TEXT_STEPS_MAX + 1 }, () => ({ kind: "trim" }))
      }
    };
    expect(
      parseCreatorDefinition({
        ...draft,
        pages: [
          {
            ...draft.pages[0],
            variables: [long]
          }
        ]
      })
    ).toBeNull();
  });
});