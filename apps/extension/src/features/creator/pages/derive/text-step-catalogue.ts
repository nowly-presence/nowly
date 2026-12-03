import type { CreatorTextStep, CreatorTextStepKind } from "@nowly/presence-creator/creator-types";
import type { BlockTone } from "@/components/shared/block-stack";

export type StepCategory = "split" | "replace" | "extract" | "case" | "clean" | "limit" | "fallback";

export const STEP_CATEGORIES: readonly {
  id: StepCategory;
  tone: BlockTone;
  kinds: readonly CreatorTextStepKind[];
}[] = [
  {
    id: "split",
    tone: "primary",
    kinds: ["split", "before", "after", "between"]
  },
  {
    id: "replace",
    tone: "warning",
    kinds: ["replace", "removePrefix", "removeSuffix"]
  },
  {
    id: "extract",
    tone: "success",
    kinds: ["regex", "digits"]
  },
  {
    id: "case",
    tone: "neutral",
    kinds: ["lowercase", "uppercase", "capitalize"]
  },
  {
    id: "clean",
    tone: "success",
    kinds: ["trim", "collapseSpaces"]
  },
  {
    id: "limit",
    tone: "warning",
    kinds: ["truncate", "firstWords"]
  },
  {
    id: "fallback",
    tone: "primary",
    kinds: ["fallback"]
  }
];

export const toneOf = (kind: CreatorTextStepKind): BlockTone => STEP_CATEGORIES.find((category) => category.kinds.includes(kind))?.tone ?? "neutral";

export const STEP_EXAMPLES: Record<
  CreatorTextStepKind,
  {
    input: string | undefined;
    step: CreatorTextStep;
  }
> = {
  split: {
    input: "Naruto - Ep 1",
    step: {
      kind: "split",
      separator: " - ",
      index: 1
    }
  },
  before: {
    input: "Naruto - Ep 1",
    step: {
      kind: "before",
      separator: " - "
    }
  },
  after: {
    input: "Naruto - Ep 1",
    step: {
      kind: "after",
      separator: " - "
    }
  },
  between: {
    input: "Naruto (Sub)",
    step: {
      kind: "between",
      start: "(",
      end: ")"
    }
  },
  replace: {
    input: "Naruto-Ep-1",
    step: {
      kind: "replace",
      find: "-",
      with: " "
    }
  },
  removePrefix: {
    input: "Watching Naruto",
    step: {
      kind: "removePrefix",
      text: "Watching "
    }
  },
  removeSuffix: {
    input: "Naruto | Site",
    step: {
      kind: "removeSuffix",
      text: " | Site"
    }
  },
  regex: {
    input: "Episode 12",
    step: {
      kind: "regex",
      pattern: "(\\d+)"
    }
  },
  trim: {
    input: "  Naruto  ",
    step: { kind: "trim" }
  },
  collapseSpaces: {
    input: "Naruto   Ep   1",
    step: { kind: "collapseSpaces" }
  },
  lowercase: {
    input: "NARUTO",
    step: { kind: "lowercase" }
  },
  uppercase: {
    input: "naruto",
    step: { kind: "uppercase" }
  },
  capitalize: {
    input: "naruto SHIPPUDEN",
    step: { kind: "capitalize" }
  },
  digits: {
    input: "1,284 views",
    step: { kind: "digits" }
  },
  truncate: {
    input: "Naruto Shippuden",
    step: {
      kind: "truncate",
      count: 8
    }
  },
  firstWords: {
    input: "Naruto Shippuden Ep 1",
    step: {
      kind: "firstWords",
      count: 2
    }
  },
  fallback: {
    input: undefined,
    step: {
      kind: "fallback",
      text: "Unknown"
    }
  }
};