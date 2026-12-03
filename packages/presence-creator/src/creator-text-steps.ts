import type { CreatorTextStep, CreatorTextStepKind } from "./creator-types";

export const TEXT_STEPS_MAX = 8;
export const TEXT_STEP_PARAM_MAX = 64;
export const TEXT_STEP_COUNT_MAX = 128;
export const TEXT_STEP_WORDS_MAX = 32;
export const TEXT_STEP_SPLIT_INDEX_MAX = 20;
export const TEXT_STEP_LAST_PART = -1;
export const TEXT_STEP_ELLIPSIS = "…";

export const TEXT_STEP_KINDS: readonly CreatorTextStepKind[] = [
  "split",
  "before",
  "after",
  "between",
  "replace",
  "removePrefix",
  "removeSuffix",
  "regex",
  "trim",
  "collapseSpaces",
  "lowercase",
  "uppercase",
  "capitalize",
  "digits",
  "truncate",
  "firstWords",
  "fallback"
];

export const createTextStep = (kind: CreatorTextStepKind): CreatorTextStep => {
  switch (kind) {
    case "split":
      return {
        kind,
        separator: " - ",
        index: 1
      };
    case "before":
    case "after":
      return {
        kind,
        separator: " - "
      };
    case "between":
      return {
        kind,
        start: "(",
        end: ")"
      };
    case "replace":
      return {
        kind,
        find: "",
        with: ""
      };
    case "removePrefix":
    case "removeSuffix":
      return {
        kind,
        text: ""
      };
    case "regex":
      return {
        kind,
        pattern: "(\\d+)"
      };
    case "truncate":
      return {
        kind,
        count: 30
      };
    case "firstWords":
      return {
        kind,
        count: 3
      };
    case "fallback":
      return {
        kind,
        text: ""
      };
    default:
      return { kind };
  }
};

export const isTextPattern = (value: string): boolean => {
  try {
    new RegExp(value, "i");
    return true;
  } catch {
    return false;
  }
};

const filled = (value: string): boolean => value.length > 0 && value.length <= TEXT_STEP_PARAM_MAX;

const inRange = (value: number, max: number): boolean => Number.isInteger(value) && value >= 1 && value <= max;

export const textStepValid = (step: CreatorTextStep): boolean => {
  switch (step.kind) {
    case "split":
      return filled(step.separator) && (step.index === TEXT_STEP_LAST_PART || inRange(step.index, TEXT_STEP_SPLIT_INDEX_MAX));
    case "before":
    case "after":
      return filled(step.separator);
    case "between":
      return filled(step.start) && filled(step.end);
    case "replace":
      return filled(step.find) && step.with.length <= TEXT_STEP_PARAM_MAX;
    case "removePrefix":
    case "removeSuffix":
    case "fallback":
      return filled(step.text);
    case "regex":
      return filled(step.pattern) && isTextPattern(step.pattern);
    case "truncate":
      return inRange(step.count, TEXT_STEP_COUNT_MAX);
    case "firstWords":
      return inRange(step.count, TEXT_STEP_WORDS_MAX);
    default:
      return true;
  }
};

const applyStep = (step: CreatorTextStep, value: string | undefined): string | undefined => {
  switch (step.kind) {
    case "split": {
      const parts = value?.split(step.separator) ?? [];
      return parts[step.index < 0 ? parts.length + step.index : step.index - 1]?.trim() || undefined;
    }
    case "before": {
      const at = value?.indexOf(step.separator) ?? -1;
      return (at < 0 ? value : value?.slice(0, at))?.trim() || undefined;
    }
    case "after": {
      const at = value?.indexOf(step.separator) ?? -1;
      return at < 0 ? undefined : value?.slice(at + step.separator.length).trim() || undefined;
    }
    case "between": {
      const from = value?.indexOf(step.start) ?? -1;

      if (!value || from < 0) return undefined;

      const rest = value.slice(from + step.start.length);
      const to = rest.indexOf(step.end);
      return to < 0 ? undefined : rest.slice(0, to).trim() || undefined;
    }
    case "replace":
      return value?.split(step.find).join(step.with) || undefined;
    case "removePrefix":
      return value?.startsWith(step.text) ? value.slice(step.text.length).trim() || undefined : value;
    case "removeSuffix":
      return value?.endsWith(step.text) ? value.slice(0, value.length - step.text.length).trim() || undefined : value;
    case "regex": {
      const match = value ? new RegExp(step.pattern, "i").exec(value) : null;
      return (match?.[1] ?? match?.[0])?.trim() || undefined;
    }
    case "trim":
      return value?.trim() || undefined;
    case "collapseSpaces":
      return value?.replace(/\s+/g, " ").trim() || undefined;
    case "lowercase":
      return value?.toLowerCase() || undefined;
    case "uppercase":
      return value?.toUpperCase() || undefined;
    case "capitalize":
      return value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : undefined;
    case "digits":
      return value?.replace(/\D/g, "") || undefined;
    case "truncate":
      return !value ? undefined : value.length > step.count ? value.slice(0, step.count - 1).trimEnd() + TEXT_STEP_ELLIPSIS : value;
    case "firstWords":
      return value?.split(/\s+/).filter(Boolean).slice(0, step.count).join(" ") || undefined;
    case "fallback":
      return value || step.text;
  }
};

export const usableTextSteps = (steps: CreatorTextStep[]): CreatorTextStep[] => steps.filter(textStepValid);

export const applyTextSteps = (value: string | undefined, steps: CreatorTextStep[]): string | undefined =>
  usableTextSteps(steps).reduce<string | undefined>((current, step) => applyStep(step, current), value);