import { addressSourceValid, isAddressSource } from "./creator-address";
import { isDiscordAppId } from "@nowly/shared/discord-app";
import type { LocaleString as LongLocale } from "@nowly/locales";
import { isCatchAllPage, isUrlTemplate, linkVariableOf, matchPaths, missingVariables } from "./creator-activity";
import { derivedProblem } from "./creator-derived";
import { conditionActionValid, conditionChecksValid, conditionTexts } from "./creator-conditions";
import { FEATURE_MAX_LENGTH, isValidDomain, isValidPresenceName, presenceSlug, textIn } from "./creator-draft";
import { writtenLocales } from "./creator-files";
import { pathMatcher } from "./creator-path-pattern";
import { optionChoiceLabelLocales, optionLabelLocales, optionProblem, withOptionVariables } from "./creator-options";
import type { CreatorDraft, CreatorStep } from "./creator-types";

export const DESCRIPTION_MAX_LENGTH = 120;
export const LONG_DESCRIPTION_MAX_LENGTH = 600;

export type CreatorIssueCode =
  | "thumbnailMissing"
  | "thumbnailRights"
  | "logoMissing"
  | "iconMissing"
  | "iconOpaque"
  | "nameMissing"
  | "nameInvalid"
  | "nameTaken"
  | "discordAppIdInvalid"
  | "domainMissing"
  | "domainInvalid"
  | "colorInvalid"
  | "englishRequired"
  | "descriptionMissing"
  | "descriptionTooLong"
  | "longDescriptionTooLong"
  | "featuresMissing"
  | "featureTooLong"
  | "pagesMissing"
  | "pageDetailsMissing"
  | "pageUnknownVariable"
  | "pageVariableInvalid"
  | "pageButtonLabelMissing"
  | "pageButtonUrlInvalid"
  | "pageImageUrlInvalid"
  | "pageCatchAllNotLast"
  | "pageAddressInvalid"
  | "pageConditionInvalid"
  | "pageConditionTextMissing"
  | "optionInvalid"
  | "optionLabelMissing"
  | "optionChoiceLabelMissing";

export type CreatorIssue = {
  step: CreatorStep;
  code: CreatorIssueCode;
  page?: string;
  locale?: LongLocale;
  detail?: string;
};

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

const visualIssues = (draft: CreatorDraft): CreatorIssue[] => {
  const { assets } = draft;
  const issues: CreatorIssue[] = [];
  if (!assets.thumbnail)
    issues.push({
      step: "visuals",
      code: "thumbnailMissing"
    });
  else if (!assets.thumbnailRightsConfirmed) issues.push({
    step: "visuals",
    code: "thumbnailRights"
  });
  if (!assets.logo) issues.push({
    step: "visuals",
    code: "logoMissing"
  });
  if (!assets.icon)
    issues.push({
      step: "visuals",
      code: "iconMissing"
    });
  else if (assets.iconTransparent === false) issues.push({
    step: "visuals",
    code: "iconOpaque"
  });
  return issues;
};

const identityIssues = (draft: CreatorDraft, takenSlugs: ReadonlySet<string>): CreatorIssue[] => {
  const issues: CreatorIssue[] = [];
  const name = draft.name.trim();
  if (!name)
    issues.push({
      step: "identity",
      code: "nameMissing"
    });
  else if (!isValidPresenceName(name))
    issues.push({
      step: "identity",
      code: "nameInvalid"
    });
  else if (draft.baseRevision === undefined && takenSlugs.has(presenceSlug(name))) issues.push({
    step: "identity",
    code: "nameTaken"
  });
  if (draft.discordAppId && !isDiscordAppId(draft.discordAppId)) issues.push({
    step: "identity",
    code: "discordAppIdInvalid"
  });
  if (draft.domains.length === 0) issues.push({
    step: "identity",
    code: "domainMissing"
  });

  for (const domain of draft.domains.filter((value) => !isValidDomain(value)))
    issues.push({
      step: "identity",
      code: "domainInvalid",
      detail: domain
    });

  if (!HEX_COLOR.test(draft.color)) issues.push({
    step: "identity",
    code: "colorInvalid"
  });
  return issues;
};

const languageIssues = (draft: CreatorDraft): CreatorIssue[] =>
  draft.translationMode === "manual" && !writtenLocales(draft).includes("en-US")
    ? [
        {
          step: "language",
          code: "englishRequired"
        }
      ]
    : [];

const textIssues = (draft: CreatorDraft): CreatorIssue[] =>
  writtenLocales(draft).flatMap((locale) => {
    const issues: CreatorIssue[] = [];
    const description = textIn(draft.description, locale);
    if (!description)
      issues.push({
        step: "identity",
        code: "descriptionMissing",
        locale
      });
    else if (description.length > DESCRIPTION_MAX_LENGTH) issues.push({
      step: "identity",
      code: "descriptionTooLong",
      locale
    });
    if (textIn(draft.longDescription, locale).length > LONG_DESCRIPTION_MAX_LENGTH) issues.push({
      step: "identity",
      code: "longDescriptionTooLong",
      locale
    });
    if (!draft.features.some((feature) => textIn(feature, locale))) issues.push({
      step: "identity",
      code: "featuresMissing",
      locale
    });
    if (draft.features.some((feature) => textIn(feature, locale).length > FEATURE_MAX_LENGTH)) issues.push({
      step: "identity",
      code: "featureTooLong",
      locale
    });
    return issues;
  });

const pageIssues = (draft: CreatorDraft): CreatorIssue[] => {
  if (draft.pages.length === 0) return [
    {
      step: "pages",
      code: "pagesMissing"
    }
  ];

  const locales = writtenLocales(draft);
  return draft.pages.flatMap((page, index) => {
    const issues: CreatorIssue[] = [];
    const isCatchAll = isCatchAllPage(page);
    if (isCatchAll && index < draft.pages.length - 1) issues.push({
      step: "pages",
      code: "pageCatchAllNotLast",
      page: page.name
    });

    const { mode } = page.match;
    if ((mode === "pattern" || mode === "regex") && matchPaths(page).some((path) => !pathMatcher(mode, path))) issues.push({
      step: "pages",
      code: "pageAddressInvalid",
      page: page.name
    });

    for (const variable of page.variables) {
      if (derivedProblem(page, variable) || (isAddressSource(variable.source) && !addressSourceValid(variable.source))) issues.push({
        step: "pages",
        code: "pageVariableInvalid",
        page: page.name,
        detail: variable.name
      });
    }

    for (const button of page.buttons) {
      const { link } = button;

      if (link.kind === "custom" ? !isUrlTemplate(link.template) : link.kind === "variable" && !linkVariableOf(page, button)) {
        issues.push({
          step: "pages",
          code: "pageButtonUrlInvalid",
          page: page.name
        });
      }
    }

    const images = [page.largeImage, ...(page.smallImage ? [page.smallImage] : [])];
    const broken = images.some((image) =>
      image.kind === "custom"
        ? !isUrlTemplate(image.template)
        : image.kind === "variable" && !page.variables.some((variable) => variable.id === image.variableId)
    );

    if (broken) {
      issues.push({
        step: "pages",
        code: "pageImageUrlInvalid",
        page: page.name
      });
    }

    const urlTemplates = [
      ...page.buttons.map((button) => (button.link.kind === "custom" ? button.link.template : "")),
      ...images.map((image) => (image.kind === "custom" ? image.template : ""))
    ];

    for (const name of new Set(urlTemplates.flatMap((template) => missingVariables(template, page.variables)))) {
      issues.push({
        step: "pages",
        code: "pageUnknownVariable",
        page: page.name,
        detail: name
      });
    }

    page.conditions.forEach((condition, position) => {
      const actions = [...condition.actions, ...condition.elseActions];
      const invalid = !conditionChecksValid(page, condition) || actions.length === 0 || actions.some((action) => !conditionActionValid(page, action));
      if (invalid) issues.push({
        step: "pages",
        code: "pageConditionInvalid",
        page: page.name,
        detail: String(position + 1)
      });
    });

    const conditionActions = page.conditions.flatMap((condition) => [...condition.actions, ...condition.elseActions]);
    const conditionUrls = conditionActions.flatMap((action) => {
      const source = action.kind === "largeImage" || action.kind === "smallImage" ? action.image : action.kind === "buttonLink" ? action.link : null;
      return source?.kind === "custom" ? [source.template] : [];
    });

    for (const name of new Set(conditionUrls.flatMap((template) => missingVariables(template, page.variables)))) {
      issues.push({
        step: "pages",
        code: "pageUnknownVariable",
        page: page.name,
        detail: name
      });
    }

    for (const locale of locales) {
      page.conditions.forEach((condition, position) => {
        const texts = [...condition.actions, ...condition.elseActions].flatMap((action) => {
          const text = conditionTexts(action);
          return text ? [textIn(text, locale)] : [];
        });
        if (texts.some((text) => !text)) issues.push({
          step: "pages",
          code: "pageConditionTextMissing",
          page: page.name,
          locale,
          detail: String(position + 1)
        });

        for (const name of new Set(texts.flatMap((text) => missingVariables(text, page.variables)))) {
          issues.push({
            step: "pages",
            code: "pageUnknownVariable",
            page: page.name,
            locale,
            detail: name
          });
        }
      });

      const details = textIn(page.details, locale);
      if (!details) issues.push({
        step: "pages",
        code: "pageDetailsMissing",
        page: page.name,
        locale
      });

      for (const button of page.buttons) {
        if (!textIn(button.label, locale)) issues.push({
          step: "pages",
          code: "pageButtonLabelMissing",
          page: page.name,
          locale
        });
      }

      const templates = [
        details,
        textIn(page.state, locale),
        ...page.buttons.map((button) => textIn(button.label, locale))
      ];

      for (const name of new Set(templates.flatMap((template) => missingVariables(template, page.variables)))) {
        issues.push({
          step: "pages",
          code: "pageUnknownVariable",
          page: page.name,
          locale,
          detail: name
        });
      }
    }

    return issues;
  });
};

const optionIssues = (draft: CreatorDraft): CreatorIssue[] =>
  (draft.options ?? []).flatMap((option) => [
    ...(optionProblem(draft, option)
      ? [
          {
            step: "options" as const,
            code: "optionInvalid" as const,
            detail: option.name
          }
        ]
      : []),
    ...optionLabelLocales(draft, option).map((locale) => ({
      step: "options" as const,
      code: "optionLabelMissing" as const,
      locale,
      detail: option.name
    })),
    ...(option.type === "select"
      ? optionChoiceLabelLocales(draft, option).map((locale) => ({
          step: "options" as const,
          code: "optionChoiceLabelMissing" as const,
          locale,
          detail: option.name
        }))
      : [])
  ]);

export const validateDraft = (source: CreatorDraft, takenSlugs: ReadonlySet<string> = new Set()): CreatorIssue[] => {
  const draft = withOptionVariables(source);
  return [
    ...visualIssues(draft),
    ...identityIssues(draft, takenSlugs),
    ...languageIssues(draft),
    ...textIssues(draft),
    ...optionIssues(draft),
    ...pageIssues(draft)
  ];
};

export const issuesForStep = (issues: CreatorIssue[], step: CreatorStep): CreatorIssue[] => issues.filter((issue) => issue.step === step);