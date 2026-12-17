import type { LocaleString as LongLocale } from "@nowly/locales";

export type LocalizedText = Partial<Record<LongLocale, string>>;

export type CreatorCategory = "streaming" | "music" | "video" | "social" | "gaming" | "tools" | "ai" | "learning" | "creator" | "other";

export type CreatorTranslationMode = "manual" | "auto";

export type CreatorActivityType = "watching" | "listening" | "playing" | "competing";

export type CreatorMatchMode = "any" | "equals" | "startsWith" | "contains" | "pattern" | "regex";

export type CreatorReadMode = "text" | "image" | "link";

export type CreatorMetaProperty = "og:title" | "og:description" | "og:image";

export type CreatorTextStep = {
  kind: "split";
  separator: string;
  index: number;
} | {
  kind: "before" | "after";
  separator: string;
} | {
  kind: "between";
  start: string;
  end: string;
} | {
  kind: "replace";
  find: string;
  with: string;
} | {
  kind: "removePrefix" | "removeSuffix";
  text: string;
} | {
  kind: "regex";
  pattern: string;
} | {
  kind: "truncate" | "firstWords";
  count: number;
} | {
  kind: "fallback";
  text: string;
} | {
  kind: "trim" | "collapseSpaces" | "lowercase" | "uppercase" | "capitalize" | "digits";
};

export type CreatorTextStepKind = CreatorTextStep["kind"];

export type CreatorSource = {
  kind: "element";
  selector: string;
  read: CreatorReadMode;
} | {
  kind: "url";
} | {
  kind: "tabTitle";
} | {
  kind: "playing";
} | {
  kind: "addressSegment";
  index: number;
} | {
  kind: "addressQuery";
  name: string;
} | {
  kind: "meta";
  property: CreatorMetaProperty;
} | {
  kind: "derived";
  from: string;
  steps: CreatorTextStep[];
} | {
  kind: "option";
  optionId: string;
};

export type CreatorVariable = {
  id: string;
  name: string;
  source: CreatorSource;
  sample?: string;
};

export type CreatorImage = {
  kind: "logo";
} | {
  kind: "variable";
  variableId: string;
} | {
  kind: "custom";
  template: string;
};

export type CreatorLink = {
  kind: "page";
} | {
  kind: "variable";
  variableId: string;
} | {
  kind: "custom";
  template: string;
};

export type CreatorButton = {
  id: string;
  label: LocalizedText;
  link: CreatorLink;
};

export type CreatorTimestamps = "media" | "elapsed";

export const CREATOR_CONDITION_OPERATORS = {
  text: ["contains", "notContains", "equals", "notEquals", "startsWith", "endsWith", "matches", "empty", "notEmpty"],
  number: ["gt", "gte", "lt", "lte", "eq", "neq", "between"],
  boolean: ["exists", "missing"]
} as const;

export type CreatorConditionType = keyof typeof CREATOR_CONDITION_OPERATORS;

export type CreatorConditionOperator = (typeof CREATOR_CONDITION_OPERATORS)[CreatorConditionType][number];

export type CreatorSmallImage = {
  kind: "icon";
} | {
  kind: "variable";
  variableId: string;
} | {
  kind: "custom";
  template: string;
};

export type CreatorTextActionKind = "details" | "state" | "imageText";

export type CreatorConditionAction = {
  id: string;
  kind: CreatorTextActionKind;
  text: LocalizedText;
} | {
  id: string;
  kind: "activityName";
  text: LocalizedText;
  activityType?: CreatorActivityType;
} | {
  id: string;
  kind: "largeImage";
  image: CreatorImage;
} | {
  id: string;
  kind: "smallImage";
  image: CreatorSmallImage;
} | {
  id: string;
  kind: "activityType";
  activityType: CreatorActivityType;
} | {
  id: string;
  kind: "timestamps";
  timestamps: CreatorTimestamps;
} | {
  id: string;
  kind: "hideButton";
  buttonId: string;
} | {
  id: string;
  kind: "buttonLabel";
  buttonId: string;
  text: LocalizedText;
} | {
  id: string;
  kind: "buttonLink";
  buttonId: string;
  link: CreatorLink;
} | {
  id: string;
  kind: "hidePresence";
};

export type CreatorConditionActionKind = CreatorConditionAction["kind"];

export type CreatorConditionCheck = {
  variableId: string;
  type: CreatorConditionType;
  operator: CreatorConditionOperator;
  value: string;
  valueMax: string;
};

export type CreatorConditionJoin = "and" | "or";

export type CreatorCondition = CreatorConditionCheck & {
  id: string;
  extraChecks: CreatorConditionCheck[];
  join: CreatorConditionJoin;
  actions: CreatorConditionAction[];
  elseActions: CreatorConditionAction[];
};

export type CreatorFolder = {
  id: string;
  name: string;
};

export type CreatorPage = {
  id: string;
  name: string;
  folderId?: string;
  match: {
    mode: CreatorMatchMode;
    path: string;
    extraPaths: string[];
  };
  activityType: CreatorActivityType;
  variables: CreatorVariable[];
  details: LocalizedText;
  state: LocalizedText;
  largeImage: CreatorImage;
  smallImage?: CreatorSmallImage;
  timestamps: CreatorTimestamps;
  buttons: CreatorButton[];
  conditions: CreatorCondition[];
};

export type CreatorAssets = {
  thumbnail?: string;
  logo?: string;
  icon?: string;
  iconTransparent?: boolean;
  thumbnailRightsConfirmed: boolean;
};

export type CreatorOptionType = "boolean" | "input" | "select" | "slider";

export type CreatorOptionChoice = {
  id: string;
  value: string;
  label: LocalizedText;
};

export type CreatorOption = {
  id: string;
  name: string;
  type: CreatorOptionType;
  label: LocalizedText;
  description: LocalizedText;
  defaultValue: string;
  choices: CreatorOptionChoice[];
  min: number;
  max: number;
  step: number;
};

export const CREATOR_STEPS = ["visuals", "identity", "language", "texts", "options", "pages", "review"] as const;

export type CreatorStep = (typeof CREATOR_STEPS)[number];

export type SubmissionStatus = "submitted" | "changes_requested" | "approved" | "in_progress" | "published" | "rejected";

export type CreatorSubmission = {
  id: string;
  status: SubmissionStatus;
  revision?: number;
  updatedAt: number;
  prUrl?: string;
  note?: string;
  lastReviewId?: string;
  lastReviewVerdict?: string;
};

export type CreatorAuthor = {
  name: string;
  github?: string;
  discord?: string;
};

export type CreatorTestRecord = {
  runs: number;
  pages: Record<string, "passed" | "failed">;
};

export type CreatorTestReport = {
  runs: number;
  pages: {
    name: string;
    status: "passed" | "failed" | "manual" | "untested";
  }[];
};

export type CreatorDraft = {
  id: string;
  createdAt: number;
  updatedAt: number;
  step: CreatorStep;
  assets: CreatorAssets;
  name: string;
  domains: string[];
  color: string;
  category: CreatorCategory;
  baseLocale: LongLocale;
  translationMode: CreatorTranslationMode;
  locales: LongLocale[];
  description: LocalizedText;
  longDescription: LocalizedText;
  features: LocalizedText[];
  options: CreatorOption[];
  folders: CreatorFolder[];
  pages: CreatorPage[];
  browsingFallback: boolean;
  discordAppId?: string;
  author: CreatorAuthor;
  submission?: CreatorSubmission;
  sentSignature?: string;
  baseRevision?: number;
  test?: CreatorTestRecord;
  review?: {
    submissionId: string;
    revision: number;
  };
};

export type CreatorExtractedValue = {
  variableId: string;
  value?: string;
};

export type CreatorMediaState = {
  currentTime: number;
  duration: number;
  paused: boolean;
};

export type CreatorExtraction = {
  url: string;
  pageId?: string;
  values: CreatorExtractedValue[];
  media?: CreatorMediaState;
};

export type CreatorPick = {
  selector: string;
  text?: string;
  image?: string;
  link?: string;
  tag: string;
  at: number;
};