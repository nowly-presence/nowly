import type { LocaleString as LongLocale } from "@nowly/locales";
import { creatorId, isReservedName, textIn, toIdentifier } from "./creator-draft";
import { writtenLocales } from "./creator-files";
import type { CreatorDraft, CreatorOption, CreatorOptionChoice, CreatorOptionType, CreatorPage, CreatorVariable, LocalizedText } from "./creator-types";

export const OPTIONS_MAX = 8;
export const OPTION_CHOICES_MAX = 10;
export const OPTION_TEXT_MAX_LENGTH = 64;
export const OPTION_VALUE_MAX_LENGTH = 32;
export const SLIDER_DEFAULT_MAX = 100;

export const OPTION_TYPES: readonly CreatorOptionType[] = ["boolean", "input", "select", "slider"];

const SETTING_KEYS: readonly string[] = ["showButtons", "showBrowsing"];

export type OptionProblem = "name" | "choices" | "range" | "default";

export const createChoice = (): CreatorOptionChoice => ({
  id: creatorId(),
  value: "",
  label: {}
});

export const createOption = (type: CreatorOptionType): CreatorOption => ({
  id: creatorId(),
  name: "",
  type,
  label: {},
  description: {},
  defaultValue: type === "boolean" ? "false" : type === "slider" ? "0" : "",
  choices:
    type === "select"
      ? [
          createChoice(),
          createChoice()
        ]
      : [],
  min: 0,
  max: SLIDER_DEFAULT_MAX,
  step: 1
});

export const optionNameTaken = (draft: CreatorDraft, option: CreatorOption): boolean =>
  isReservedName(option.name) ||
  SETTING_KEYS.includes(option.name) ||
  draft.options.some((entry) => entry.id !== option.id && entry.name === option.name) ||
  draft.pages.some((page) => page.variables.some((variable) => variable.source.kind !== "option" && variable.name === option.name));

export const addOption = (draft: CreatorDraft, option: CreatorOption): {
  draft: CreatorDraft;
  option: CreatorOption;
} => {
  const base = toIdentifier(option.name) || "option";
  let name = base;

  for (let index = 2; optionNameTaken(draft, { ...option, name }); index++) name = `${base}${index}`;

  const added = { ...option, name };
  return {
    draft: {
      ...draft,
      options: [...draft.options, added]
    },
    option: added
  };
};

export const removeOption = (draft: CreatorDraft, id: string): CreatorDraft => ({
  ...draft,
  options: draft.options.filter((option) => option.id !== id)
});

const isNumber = (value: string): boolean => value.trim() !== "" && Number.isFinite(Number(value));

export const optionProblem = (draft: CreatorDraft, option: CreatorOption): OptionProblem | null => {
  if (!/^[a-z][a-zA-Z0-9]{0,31}$/.test(option.name) || optionNameTaken(draft, option)) return "name";

  if (option.type === "select") {
    const values = option.choices.map((choice) => choice.value.trim());

    if (values.length < 2 || values.some((value) => !value) || new Set(values).size !== values.length) return "choices";
  }

  if (option.type === "slider") {
    if (!(option.min < option.max) || !(option.step > 0)) return "range";

    const value = Number(option.defaultValue);

    if (!isNumber(option.defaultValue) || value < option.min || value > option.max) return "default";
  }

  return null;
};

export const optionLabelLocales = (draft: CreatorDraft, option: CreatorOption): LongLocale[] =>
  writtenLocales(draft).filter((locale) => !textIn(option.label, locale));

export const optionChoiceLabelLocales = (draft: CreatorDraft, option: CreatorOption): LongLocale[] =>
  writtenLocales(draft).filter((locale) => option.choices.some((choice) => !textIn(choice.label, locale)));

export const optionDefault = (option: CreatorOption): string => {
  if (option.type !== "select") return option.defaultValue;

  const values = option.choices.map((choice) => choice.value.trim()).filter(Boolean);
  return values.includes(option.defaultValue.trim()) ? option.defaultValue.trim() : (values[0] ?? "");
};

export const optionRuntimeValue = (option: CreatorOption, raw?: string | number | boolean): string | undefined => {
  const text = raw === undefined ? optionDefault(option) : String(raw);

  if (option.type === "boolean") return text === "true" ? "true" : undefined;

  return text.trim() || undefined;
};

export const optionVariable = (option: CreatorOption): CreatorVariable => ({
  id: option.id,
  name: option.name,
  source: {
    kind: "option",
    optionId: option.id
  },
  sample: optionRuntimeValue(option)
});

export const isOptionVariable = (variable: CreatorVariable): boolean => variable.source.kind === "option";

export const pageWithOptions = (draft: CreatorDraft, page: CreatorPage): CreatorPage => {
  const known = new Set(page.variables.map((variable) => variable.id));
  const added = usableOptions(draft)
    .filter((option) => !known.has(option.id))
    .map(optionVariable);

  return added.length === 0 ? page : { ...page, variables: [...page.variables, ...added] };
};

export const withOptionVariables = (draft: CreatorDraft): CreatorDraft =>
  (draft.options ?? []).length === 0 ? draft : { ...draft, pages: draft.pages.map((page) => pageWithOptions(draft, page)) };

const localizedSetting = (draft: CreatorDraft, text: LocalizedText): Record<string, string> =>
  Object.fromEntries(
    writtenLocales(draft).flatMap((locale) => {
      const value = textIn(text, locale) || textIn(text, draft.baseLocale);
      return value ? [[locale, value]] : [];
    })
  );

export const optionSetting = (draft: CreatorDraft, option: CreatorOption): Record<string, unknown> => {
  const description = localizedSetting(draft, option.description);
  const common = {
    label: localizedSetting(draft, option.label),
    ...(Object.keys(description).length > 0 ? { description } : {})
  };

  switch (option.type) {
    case "boolean":
      return {
        type: "boolean",
        default: option.defaultValue === "true",
        ...common
      };
    case "input":
      return {
        type: "input",
        default: option.defaultValue,
        ...common
      };
    case "select":
      return {
        type: "select",
        default: optionDefault(option),
        options: option.choices.map((choice) => ({
          value: choice.value,
          label: localizedSetting(draft, choice.label)
        })),
        ...common
      };
    case "slider":
      return {
        type: "slider",
        default: Number(option.defaultValue),
        min: option.min,
        max: option.max,
        step: option.step,
        ...common
      };
  }
};

export const usableOptions = (draft: CreatorDraft): CreatorOption[] => (draft.options ?? []).filter((option) => !optionProblem(draft, option));

export const optionSettings = (draft: CreatorDraft): Record<string, Record<string, unknown>> =>
  Object.fromEntries(
    usableOptions(draft).map((option) => [
      option.name,
      optionSetting(draft, option)
    ])
  );