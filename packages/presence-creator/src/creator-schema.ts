import { SUPPORTED_LOCALES } from "@nowly/locales";
import { DISCORD_APP_ID_PATTERN } from "@nowly/shared/discord-app";
import { z } from "zod";
import { ADDRESS_QUERY_NAME_MAX, ADDRESS_SEGMENT_MAX } from "./creator-address";
import { CONDITION_ACTIONS_MAX, CONDITION_CHECKS_MAX, CONDITION_VALUE_MAX_LENGTH, CONDITIONS_PER_PAGE_MAX } from "./creator-conditions";
import { TEXT_STEP_COUNT_MAX, TEXT_STEP_LAST_PART, TEXT_STEP_PARAM_MAX, TEXT_STEP_SPLIT_INDEX_MAX, TEXT_STEP_WORDS_MAX, TEXT_STEPS_MAX } from "./creator-text-steps";
import { OPTION_CHOICES_MAX, OPTION_TEXT_MAX_LENGTH, OPTION_VALUE_MAX_LENGTH, OPTIONS_MAX } from "./creator-options";
import { BUTTONS_MAX, EXTRA_PATHS_MAX, FOLDER_NAME_MAX_LENGTH, FOLDERS_MAX, FEATURE_MAX_LENGTH, FEATURES_MAX, PRESENCE_NAME_MAX_LENGTH } from "./creator-draft";
import { CREATOR_CONDITION_OPERATORS, CREATOR_STEPS, type CreatorDraft } from "./creator-types";
import { DESCRIPTION_MAX_LENGTH, LONG_DESCRIPTION_MAX_LENGTH } from "./creator-validation";

export const CREATOR_ID_PATTERN = /^[A-Za-z0-9]{8}$/;
export const PAGES_MAX = 100;
export const VARIABLES_PER_PAGE_MAX = 50;
export const PAGE_NAME_MAX_LENGTH = 40;
export const SELECTOR_MAX_LENGTH = 300;
export const TEMPLATE_MAX_LENGTH = 256;
export const PAGE_TEXT_MAX_LENGTH = 128;
export const BUTTON_LABEL_MAX_LENGTH = 32;
export const DOMAINS_MAX = 10;
export const DOMAIN_MAX_LENGTH = 253;
export const PATH_MAX_LENGTH = 256;
export const SAMPLE_MAX_LENGTH = 512;
export const AUTHOR_NAME_MAX_LENGTH = 128;
const VARIABLE_NAME = /^[a-z][a-zA-Z0-9]{0,31}$/;
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const plainText = (max: number) =>
  z
    .string()
    .max(max)
    .refine((value) => !CONTROL_CHARACTERS.test(value), "control characters")
    .transform((value) => value.replace(/\s+/g, " "));

const localized = (max: number) => z.partialRecord(z.enum(SUPPORTED_LOCALES), plainText(max));

const localId = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

const stepText = z.string().max(TEXT_STEP_PARAM_MAX);

export const stepSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("split"),
    separator: stepText,
    index: z.number().int().min(TEXT_STEP_LAST_PART).max(TEXT_STEP_SPLIT_INDEX_MAX)
  }),
  z.object({
    kind: z.enum(["before", "after"]),
    separator: stepText
  }),
  z.object({
    kind: z.literal("between"),
    start: stepText,
    end: stepText
  }),
  z.object({
    kind: z.literal("replace"),
    find: stepText,
    with: stepText
  }),
  z.object({
    kind: z.enum(["removePrefix", "removeSuffix", "fallback"]),
    text: stepText
  }),
  z.object({
    kind: z.literal("regex"),
    pattern: stepText
  }),
  z.object({
    kind: z.literal("truncate"),
    count: z.number().int().min(1).max(TEXT_STEP_COUNT_MAX)
  }),
  z.object({
    kind: z.literal("firstWords"),
    count: z.number().int().min(1).max(TEXT_STEP_WORDS_MAX)
  }),
  z.object({ kind: z.enum(["trim", "collapseSpaces", "lowercase", "uppercase", "capitalize", "digits"]) })
]);

const sourceSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("element"),
    selector: z
      .string()
      .min(1)
      .max(SELECTOR_MAX_LENGTH)
      .refine((value) => !CONTROL_CHARACTERS.test(value), "control characters"),
    read: z.enum(["text", "image", "link"])
  }),
  z.object({ kind: z.literal("tabTitle") }),
  z.object({ kind: z.literal("playing") }),
  z.object({ kind: z.literal("url") }),
  z.object({
    kind: z.literal("addressSegment"),
    index: z.number().int().min(1).max(ADDRESS_SEGMENT_MAX)
  }),
  z.object({
    kind: z.literal("addressQuery"),
    name: z.string().trim().min(1).max(ADDRESS_QUERY_NAME_MAX)
  }),
  z.object({
    kind: z.literal("meta"),
    property: z.enum(["og:title", "og:description", "og:image"])
  }),
  z.object({
    kind: z.literal("derived"),
    from: localId,
    steps: z.array(stepSchema).max(TEXT_STEPS_MAX)
  })
]);

const variableSchema = z.object({
  id: localId,
  name: z.string().regex(VARIABLE_NAME),
  source: sourceSchema,
  sample: plainText(SAMPLE_MAX_LENGTH).optional()
});

const customTemplate = z
  .string()
  .max(TEMPLATE_MAX_LENGTH)
  .refine((value) => !CONTROL_CHARACTERS.test(value), "control characters");

const imageSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("logo") }),
  z.object({
    kind: z.literal("variable"),
    variableId: localId
  }),
  z.object({
    kind: z.literal("custom"),
    template: customTemplate
  })
]);

const linkSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("page") }),
  z.object({
    kind: z.literal("variable"),
    variableId: localId
  }),
  z.object({
    kind: z.literal("custom"),
    template: customTemplate
  })
]);

const buttonSchema = z.object({
  id: localId,
  label: localized(BUTTON_LABEL_MAX_LENGTH),
  link: linkSchema.default({ kind: "page" })
});

const smallImageSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("icon") }),
  z.object({
    kind: z.literal("variable"),
    variableId: localId
  }),
  z.object({
    kind: z.literal("custom"),
    template: customTemplate
  })
]);

const activityTypeSchema = z.enum(["watching", "listening", "playing", "competing"]);

const conditionActionSchema = z.union([
  z.object({
    id: localId,
    kind: z.enum(["details", "state", "imageText"]),
    text: localized(PAGE_TEXT_MAX_LENGTH)
  }),
  z.object({
    id: localId,
    kind: z.literal("activityName"),
    text: localized(PAGE_TEXT_MAX_LENGTH),
    activityType: activityTypeSchema.optional()
  }),
  z.object({
    id: localId,
    kind: z.literal("largeImage"),
    image: imageSchema
  }),
  z.object({
    id: localId,
    kind: z.literal("smallImage"),
    image: smallImageSchema
  }),
  z.object({
    id: localId,
    kind: z.literal("activityType"),
    activityType: activityTypeSchema
  }),
  z.object({
    id: localId,
    kind: z.literal("timestamps"),
    timestamps: z.enum(["media", "elapsed"])
  }),
  z.object({
    id: localId,
    kind: z.literal("hideButton"),
    buttonId: localId
  }),
  z.object({
    id: localId,
    kind: z.literal("buttonLabel"),
    buttonId: localId,
    text: localized(BUTTON_LABEL_MAX_LENGTH)
  }),
  z.object({
    id: localId,
    kind: z.literal("buttonLink"),
    buttonId: localId,
    link: linkSchema
  }),
  z.object({
    id: localId,
    kind: z.literal("hidePresence")
  })
]);

const conditionValue = plainText(CONDITION_VALUE_MAX_LENGTH);

const conditionCheckShape = {
  variableId: localId,
  type: z.enum(["text", "number", "boolean"]),
  operator: z.enum([...CREATOR_CONDITION_OPERATORS.text, ...CREATOR_CONDITION_OPERATORS.number, ...CREATOR_CONDITION_OPERATORS.boolean]),
  value: conditionValue,
  valueMax: conditionValue.default("")
};

const conditionSchema = z.object({
  id: localId,
  ...conditionCheckShape,
  extraChecks: z
    .array(z.object(conditionCheckShape))
    .max(CONDITION_CHECKS_MAX - 1)
    .default([]),
  join: z.enum(["and", "or"]).default("and"),
  actions: z.array(conditionActionSchema).max(CONDITION_ACTIONS_MAX),
  elseActions: z.array(conditionActionSchema).max(CONDITION_ACTIONS_MAX)
});

const folderSchema = z.object({
  id: localId,
  name: plainText(FOLDER_NAME_MAX_LENGTH)
});

const pageSchema = z.object({
  id: localId,
  name: plainText(PAGE_NAME_MAX_LENGTH),
  folderId: localId.optional(),
  match: z.object({
    mode: z.enum(["any", "equals", "startsWith", "contains", "pattern", "regex"]),
    path: z.string().max(PATH_MAX_LENGTH),
    extraPaths: z.array(z.string().max(PATH_MAX_LENGTH)).max(EXTRA_PATHS_MAX).default([])
  }),
  activityType: activityTypeSchema,
  variables: z.array(variableSchema).max(VARIABLES_PER_PAGE_MAX),
  details: localized(PAGE_TEXT_MAX_LENGTH),
  state: localized(PAGE_TEXT_MAX_LENGTH),
  largeImage: imageSchema,
  smallImage: smallImageSchema.optional(),
  timestamps: z.enum(["media", "elapsed"]),
  buttons: z.array(buttonSchema).max(BUTTONS_MAX),
  conditions: z.array(conditionSchema).max(CONDITIONS_PER_PAGE_MAX).default([])
});

const optionSchema = z.object({
  id: localId,
  name: z.string().regex(VARIABLE_NAME),
  type: z.enum(["boolean", "input", "select", "slider"]),
  label: localized(OPTION_TEXT_MAX_LENGTH),
  description: localized(PAGE_TEXT_MAX_LENGTH),
  defaultValue: plainText(OPTION_VALUE_MAX_LENGTH),
  choices: z
    .array(
      z.object({
        id: localId,
        value: plainText(OPTION_VALUE_MAX_LENGTH),
        label: localized(OPTION_TEXT_MAX_LENGTH)
      })
    )
    .max(OPTION_CHOICES_MAX),
  min: z.number().finite(),
  max: z.number().finite(),
  step: z.number().finite()
});

export const creatorDefinitionSchema = z.object({
  id: z.string().regex(CREATOR_ID_PATTERN),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
  step: z.preprocess((value) => (value === "texts" ? "identity" : value), z.enum(CREATOR_STEPS)),
  name: plainText(PRESENCE_NAME_MAX_LENGTH),
  domains: z.array(z.string().min(1).max(DOMAIN_MAX_LENGTH)).min(1).max(DOMAINS_MAX),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  category: z.enum(["streaming", "music", "video", "social", "gaming", "tools", "ai", "learning", "creator", "other"]),
  baseLocale: z.enum(SUPPORTED_LOCALES),
  translationMode: z.enum(["manual", "auto"]),
  locales: z.array(z.enum(SUPPORTED_LOCALES)).max(SUPPORTED_LOCALES.length),
  description: localized(DESCRIPTION_MAX_LENGTH),
  longDescription: localized(LONG_DESCRIPTION_MAX_LENGTH),
  features: z.array(localized(FEATURE_MAX_LENGTH)).max(FEATURES_MAX),
  options: z.array(optionSchema).max(OPTIONS_MAX).default([]),
  folders: z.array(folderSchema).max(FOLDERS_MAX).default([]),
  pages: z.array(pageSchema).min(1).max(PAGES_MAX),
  browsingFallback: z.boolean(),
  discordAppId: z.string().regex(DISCORD_APP_ID_PATTERN).optional(),
  author: z.object({
    name: plainText(AUTHOR_NAME_MAX_LENGTH),
    github: z.string().max(64).optional(),
    discord: z.string().max(64).optional()
  })
});

export type CreatorDefinition = Omit<CreatorDraft, "assets" | "submission" | "sentSignature" | "baseRevision" | "test">;

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);

const upgradeLegacyPage = (page: unknown): unknown => {
  if (!isRecord(page) || "buttons" in page || !("button" in page)) return page;

  const { button, ...rest } = page;
  const legacy = isRecord(button) ? button : null;

  return {
    ...rest,
    buttons:
      legacy?.enabled === true
        ? [
            {
              id: "button1",
              label: legacy.label ?? {},
              link: legacy.link ?? { kind: "page" }
            }
          ]
        : []
  };
};

const upgradeLegacyDefinition = (value: unknown): unknown =>
  isRecord(value) && Array.isArray(value.pages) ? { ...value, pages: value.pages.map(upgradeLegacyPage) } : value;

export const parseCreatorDefinition = (value: unknown): CreatorDefinition | null => {
  const parsed = creatorDefinitionSchema.safeParse(upgradeLegacyDefinition(value));
  return parsed.success ? parsed.data : null;
};

export type DefinitionProblemReason = "tooMany" | "tooLong" | "tooShort" | "required" | "format" | "invalid";

export type DefinitionProblem = {
  field: string;
  reason: DefinitionProblemReason;
  limit?: number;
  page?: string;
};

const PROBLEMS_MAX = 10;

const problemReason = (issue: z.core.$ZodIssue): {
  reason: DefinitionProblemReason;
  limit?: number;
} => {
  if (issue.code === "too_big") return {
    reason: issue.origin === "array" ? "tooMany" : "tooLong",
    limit: Number(issue.maximum)
  };
  if (issue.code === "too_small") return {
    reason: "tooShort",
    limit: Number(issue.minimum)
  };
  if (issue.code === "invalid_format") return {
    reason: "format"
  };
  if (issue.code === "invalid_type" && issue.input === undefined) return {
    reason: "required"
  };

  return {
    reason: "invalid"
  };
};

export const explainDefinition = (value: unknown): DefinitionProblem[] => {
  const parsed = creatorDefinitionSchema.safeParse(upgradeLegacyDefinition(value));

  if (parsed.success) return [];

  const pages = isRecord(value) && Array.isArray(value.pages) ? value.pages : [];
  const seen = new Set<string>();
  const problems: DefinitionProblem[] = [];

  for (const issue of parsed.error.issues) {
    const path = issue.path.filter((part): part is string | number => typeof part !== "symbol");

    const field = path.filter((part) => typeof part === "string" && !(SUPPORTED_LOCALES as readonly string[]).includes(part)).join(".");
    const [root, index] = path;
    const page =
      root === "pages" && typeof index === "number" && isRecord(pages[index]) && typeof pages[index].name === "string" ? pages[index].name : undefined;
    const problem: DefinitionProblem = {
      field: field || "definition",
      page,
      ...problemReason(issue)
    };
    const key = `${problem.field}|${problem.reason}|${page ?? ""}`;

    if (seen.has(key)) continue;

    seen.add(key);
    problems.push(problem);

    if (problems.length >= PROBLEMS_MAX) break;
  }

  return problems;
};