import { TEXT_STEP_ELLIPSIS, usableTextSteps } from "./creator-text-steps";
import type { CreatorTextStep, CreatorTextStepKind } from "./creator-types";

export type TextStepHelper =
  | "split"
  | "before"
  | "after"
  | "between"
  | "replace"
  | "removePrefix"
  | "removeSuffix"
  | "regex"
  | "trim"
  | "collapse"
  | "lower"
  | "upper"
  | "capitalize"
  | "digits"
  | "truncate"
  | "words"
  | "fallback"
  | "https";

const SIGNATURE = "value: string | undefined";
const RETURNS = "string | undefined";

export const TEXT_STEP_HELPER_SOURCES: Record<TextStepHelper, string[]> = {
  split: [
    `const textStepSplit = (${SIGNATURE}, separator: string, index: number): ${RETURNS} => {`,
    "  const parts = value?.split(separator) ?? []",
    "  return parts[index < 0 ? parts.length + index : index - 1]?.trim() || undefined",
    "}"
  ],
  before: [
    `const textStepBefore = (${SIGNATURE}, separator: string): ${RETURNS} => {`,
    "  const at = value?.indexOf(separator) ?? -1",
    "  return (at < 0 ? value : value?.slice(0, at))?.trim() || undefined",
    "}"
  ],
  after: [
    `const textStepAfter = (${SIGNATURE}, separator: string): ${RETURNS} => {`,
    "  const at = value?.indexOf(separator) ?? -1",
    "  return at < 0 ? undefined : value?.slice(at + separator.length).trim() || undefined",
    "}"
  ],
  between: [
    `const textStepBetween = (${SIGNATURE}, start: string, end: string): ${RETURNS} => {`,
    "  const from = value?.indexOf(start) ?? -1",
    "  if (!value || from < 0) return undefined",
    "  const rest = value.slice(from + start.length)",
    "  const to = rest.indexOf(end)",
    "  return to < 0 ? undefined : rest.slice(0, to).trim() || undefined",
    "}"
  ],
  replace: [`const textStepReplace = (${SIGNATURE}, find: string, replacement: string): ${RETURNS} =>`, "  value?.split(find).join(replacement) || undefined"],
  removePrefix: [
    `const textStepRemovePrefix = (${SIGNATURE}, text: string): ${RETURNS} =>`,
    "  value?.startsWith(text) ? value.slice(text.length).trim() || undefined : value"
  ],
  removeSuffix: [
    `const textStepRemoveSuffix = (${SIGNATURE}, text: string): ${RETURNS} =>`,
    "  value?.endsWith(text) ? value.slice(0, value.length - text.length).trim() || undefined : value"
  ],
  regex: [
    `const textStepRegex = (${SIGNATURE}, pattern: string): ${RETURNS} => {`,
    '  const match = value ? new RegExp(pattern, "i").exec(value) : null',
    "  return (match?.[1] ?? match?.[0])?.trim() || undefined",
    "}"
  ],
  trim: [`const textStepTrim = (${SIGNATURE}): ${RETURNS} => value?.trim() || undefined`],
  collapse: [`const textStepCollapse = (${SIGNATURE}): ${RETURNS} => value?.replace(/\\s+/g, " ").trim() || undefined`],
  lower: [`const textStepLower = (${SIGNATURE}): ${RETURNS} => value?.toLowerCase() || undefined`],
  upper: [`const textStepUpper = (${SIGNATURE}): ${RETURNS} => value?.toUpperCase() || undefined`],
  capitalize: [
    `const textStepCapitalize = (${SIGNATURE}): ${RETURNS} =>`,
    "  value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : undefined"
  ],
  digits: [`const textStepDigits = (${SIGNATURE}): ${RETURNS} => value?.replace(/\\D/g, "") || undefined`],
  truncate: [
    `const textStepTruncate = (${SIGNATURE}, count: number): ${RETURNS} =>`,
    `  !value ? undefined : value.length > count ? value.slice(0, count - 1).trimEnd() + ${JSON.stringify(TEXT_STEP_ELLIPSIS)} : value`
  ],
  words: [
    `const textStepWords = (${SIGNATURE}, count: number): ${RETURNS} =>`,
    '  value?.split(/\\s+/).filter(Boolean).slice(0, count).join(" ") || undefined'
  ],
  fallback: [`const textStepFallback = (${SIGNATURE}, text: string): ${RETURNS} => value || text`],
  https: [`const textStepHttps = (${SIGNATURE}): ${RETURNS} => (value?.startsWith("https://") ? value : undefined)`]
};

export const TEXT_STEP_HELPER_ORDER = Object.keys(TEXT_STEP_HELPER_SOURCES) as TextStepHelper[];

const HELPER_OF: Record<CreatorTextStepKind, TextStepHelper> = {
  split: "split",
  before: "before",
  after: "after",
  between: "between",
  replace: "replace",
  removePrefix: "removePrefix",
  removeSuffix: "removeSuffix",
  regex: "regex",
  trim: "trim",
  collapseSpaces: "collapse",
  lowercase: "lower",
  uppercase: "upper",
  capitalize: "capitalize",
  digits: "digits",
  truncate: "truncate",
  firstWords: "words",
  fallback: "fallback"
};

export const textStepHelper = (step: CreatorTextStep): TextStepHelper => HELPER_OF[step.kind];

const helperName = (helper: TextStepHelper): string => `textStep${helper.charAt(0).toUpperCase()}${helper.slice(1)}`;

const quote = (value: string): string => JSON.stringify(value);

const parameters = (step: CreatorTextStep): string[] => {
  switch (step.kind) {
    case "split":
      return [
        quote(step.separator),
        String(step.index)
      ];
    case "before":
    case "after":
      return [quote(step.separator)];
    case "between":
      return [
        quote(step.start),
        quote(step.end)
      ];
    case "replace":
      return [
        quote(step.find),
        quote(step.with)
      ];
    case "removePrefix":
    case "removeSuffix":
    case "fallback":
      return [quote(step.text)];
    case "regex":
      return [quote(step.pattern)];
    case "truncate":
    case "firstWords":
      return [String(step.count)];
    default:
      return [];
  }
};

export const textStepExpression = (steps: CreatorTextStep[], input: string, httpsOnly = false): string => {
  const chain = usableTextSteps(steps).reduce((current, step) => `${helperName(textStepHelper(step))}(${[current, ...parameters(step)].join(", ")})`, input);
  return httpsOnly ? `${helperName("https")}(${chain})` : chain;
};

export const textStepHelperSource = (helpers: Iterable<TextStepHelper>): string[] => {
  const used = new Set(helpers);
  return TEXT_STEP_HELPER_ORDER.filter((helper) => used.has(helper)).flatMap((helper) => ["", ...TEXT_STEP_HELPER_SOURCES[helper]]);
};