import { buildPreviewActivity, matchesPage, templateTokens, valuesByName, type CreatorImageAssets, type CreatorPreviewActivity } from "./creator-activity";
import { CREATOR_BUILTIN_STRINGS } from "./creator-builtin-strings";
import { firedActions } from "./creator-conditions";
import { writtenLocales } from "./creator-files";
import { optionRuntimeValue, optionSettings, pageWithOptions } from "./creator-options";
import type { CreatorDraft, CreatorExtraction, CreatorPage } from "./creator-types";
import type { LocaleString as LongLocale } from "@nowly/locales";

const BROWSING_TYPE = 3;

export type CreatorRuntimeActivity = Partial<CreatorPreviewActivity> & {
  largeImageKey?: string;
  smallImageKey?: string;
};

export type CreatorRuntimeOptions = {
  nowMs: number;
  startedAtMs: number;
  pageUrl: string;
  assets: CreatorImageAssets;
  showButtons: boolean;
  showBrowsing: boolean;
  optionValues?: Record<string, string | number | boolean>;
};

const missingFirstLine = (draft: CreatorDraft, rawPage: CreatorPage, extraction: CreatorExtraction): boolean => {
  const page = pageWithOptions(draft, rawPage);
  const values = valuesByName(page, extraction);

  if (firedActions(page, values).some((action) => action.kind === "details")) return false;

  const names = new Set(page.variables.map((variable) => variable.name));
  return templateTokens(page.details[draft.baseLocale] ?? "").some((name) => names.has(name) && !values[name]);
};

export const resolveCreatorActivity =
  (draft: CreatorDraft, pathname: string, extraction: CreatorExtraction, locale: LongLocale, options: CreatorRuntimeOptions): CreatorRuntimeActivity | null => {
    const page = draft.pages.find((entry) => matchesPage(entry, pathname));

    if (!page) return draft.browsingFallback && options.showBrowsing
      ? { details: draft.name.trim(), state: CREATOR_BUILTIN_STRINGS[locale].browsing, largeImageKey: options.assets.logo, type: BROWSING_TYPE }
      : null;

    const withValues = {
      ...extraction,
      values: [
        ...extraction.values,
        ...(draft.options ?? []).map((option) => ({
          variableId: option.id,
          value: optionRuntimeValue(option, options.optionValues?.[option.name])
        }))
      ]
    };
    const preview = buildPreviewActivity(draft, page, withValues, locale, options);

    if (preview.hidden || missingFirstLine(draft, page, withValues)) return null;

    return {
      ...preview.activity,
      buttons: options.showButtons ? preview.activity.buttons : undefined,
      largeImageKey: preview.largeImage,
      smallImageKey: preview.smallImage
    };
  };

const settingDefinition = (draft: CreatorDraft, key: "showButtons" | "showBrowsing", fallback: boolean) => {
  const locales: LongLocale[] = [...new Set<LongLocale>(["en-US", ...writtenLocales(draft)])];
  const texts = (field: "Label" | "Description") => Object.fromEntries(locales.map((locale) => [locale, CREATOR_BUILTIN_STRINGS[locale][`${key}${field}`]]));
  return {
    type: "boolean",
    default: fallback,
    label: texts("Label"),
    description: texts("Description")
  };
};

export const creatorSettings = (draft: CreatorDraft): Record<string, unknown> => ({
  ...(draft.pages.some((page) => page.buttons.length > 0) ? { showButtons: settingDefinition(draft, "showButtons", true) } : {}),
  ...(draft.browsingFallback ? { showBrowsing: settingDefinition(draft, "showBrowsing", false) } : {}),
  ...optionSettings(draft)
});