import { MAX_TRANSLATION_BATCH_CHARACTERS, translateTexts, type TranslationTrace } from "@/shared/translation";
import { SUPPORTED_LOCALES, type LocaleString } from "@nowly/locales";
import { OPTION_TEXT_MAX_LENGTH } from "@nowly/presence-creator/creator-options";
import { BUTTON_LABEL_MAX_LENGTH, DESCRIPTION_MAX_LENGTH, FEATURE_MAX_LENGTH, LONG_DESCRIPTION_MAX_LENGTH, PAGE_TEXT_MAX_LENGTH, templateTokens, type CreatorConditionAction, type CreatorDefinition, type LocalizedText } from "@nowly/presence-creator";

const TRANSLATION_LOCALES: readonly LocaleString[] = SUPPORTED_LOCALES;

type SourceItem = {
  key: string;
  text: string;
  max: number;
};

const conditionActions = (page: CreatorDefinition["pages"][number]): CreatorConditionAction[] =>
  page.conditions.flatMap((condition) => [...condition.actions, ...condition.elseActions]);

const collect = (definition: CreatorDefinition): SourceItem[] => {
  const base = definition.baseLocale;
  const item = (key: string, text: LocalizedText, max: number): SourceItem[] => {
    const value = text[base]?.trim();
    return value
      ? [
          {
            key,
            text: value,
            max
          }
        ]
      : [];
  };
  return [
    ...item("description", definition.description, DESCRIPTION_MAX_LENGTH),
    ...item("longDescription", definition.longDescription, LONG_DESCRIPTION_MAX_LENGTH),
    ...definition.features.flatMap((feature, index) => item(`features.${index}`, feature, FEATURE_MAX_LENGTH)),
    ...definition.options.flatMap((option) => [
      ...item(`options.${option.id}.label`, option.label, OPTION_TEXT_MAX_LENGTH),
      ...item(`options.${option.id}.description`, option.description, PAGE_TEXT_MAX_LENGTH),
      ...option.choices.flatMap((choice) => item(`options.${option.id}.choices.${choice.id}.label`, choice.label, OPTION_TEXT_MAX_LENGTH))
    ]),
    ...definition.pages.flatMap((page) => [
      ...item(`pages.${page.id}.details`, page.details, PAGE_TEXT_MAX_LENGTH),
      ...item(`pages.${page.id}.state`, page.state, PAGE_TEXT_MAX_LENGTH),
      ...page.buttons.flatMap((button) => item(`pages.${page.id}.buttons.${button.id}`, button.label, BUTTON_LABEL_MAX_LENGTH)),
      ...conditionActions(page).flatMap((action) =>
        "text" in action
          ? item(`pages.${page.id}.conditions.${action.id}`, action.text, action.kind === "buttonLabel" ? BUTTON_LABEL_MAX_LENGTH : PAGE_TEXT_MAX_LENGTH)
          : []
      )
    ])
  ];
};

const sameTokens = (a: string, b: string): boolean => JSON.stringify(templateTokens(a).sort()) === JSON.stringify(templateTokens(b).sort());

export const shorten = (text: string, max: number): string => {
  if (text.length <= max) return text;

  const cut = text.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  return (space > 0 ? cut.slice(0, space) : text.slice(0, max)).replace(/[\s,;:.-]+$/, "");
};

export const fitTranslation = (source: SourceItem, translated: string | undefined): string => {
  const text = translated?.trim().replace(/\s+/g, " ");

  // A cut button label reads as broken, the base text does not.
  if (!text || (source.max === BUTTON_LABEL_MAX_LENGTH && text.length > source.max)) return source.text;

  const fitted = shorten(text, source.max);
  return sameTokens(fitted, source.text) ? fitted : source.text;
};

const withLocale = (text: LocalizedText, locale: LocaleString, value: string | undefined): LocalizedText =>
  value === undefined ? text : { ...text, [locale]: value };

const applyTranslations = (definition: CreatorDefinition, translations: Map<LocaleString, Map<string, string>>): CreatorDefinition => {
  let next: CreatorDefinition = definition;

  for (const [locale, values] of translations) {
    next = {
      ...next,
      description: withLocale(next.description, locale, values.get("description")),
      longDescription: withLocale(next.longDescription, locale, values.get("longDescription")),
      features: next.features.map((feature, index) => withLocale(feature, locale, values.get(`features.${index}`))),
      options: next.options.map((option) => ({
        ...option,
        label: withLocale(option.label, locale, values.get(`options.${option.id}.label`)),
        description: withLocale(option.description, locale, values.get(`options.${option.id}.description`)),
        choices: option.choices.map((choice) => ({
          ...choice,
          label: withLocale(choice.label, locale, values.get(`options.${option.id}.choices.${choice.id}.label`))
        }))
      })),
      pages: next.pages.map((page) => ({
        ...page,
        details: withLocale(page.details, locale, values.get(`pages.${page.id}.details`)),
        state: withLocale(page.state, locale, values.get(`pages.${page.id}.state`)),
        buttons: page.buttons.map((button) => ({
          ...button,
          label: withLocale(button.label, locale, values.get(`pages.${page.id}.buttons.${button.id}`))
        })),
        conditions: page.conditions.map((condition) => {
          const translate = (action: CreatorConditionAction): CreatorConditionAction =>
            "text" in action ? { ...action, text: withLocale(action.text, locale, values.get(`pages.${page.id}.conditions.${action.id}`)) } : action;
          return {
            ...condition,
            actions: condition.actions.map(translate),
            elseActions: condition.elseActions.map(translate)
          };
        })
      }))
    };
  }

  return {
    ...next,
    translationMode: "manual",
    locales: [definition.baseLocale, ...translations.keys()]
  };
};

export const translateDefinition = async (definition: CreatorDefinition, trace: TranslationTrace = {
  source: "presence-submission",
  id: "unlabeled"
}): Promise<CreatorDefinition> => {
  const items = collect(definition);
  const targets = TRANSLATION_LOCALES.filter((locale) => locale !== definition.baseLocale);
  console.info(
    `[translation] ${JSON.stringify({
      event: "submission-start",
      trace,
      from: definition.baseLocale,
      to: targets,
      itemCount: items.length,
      targetCount: targets.length,
      sourceCharacters: items.reduce((total, item) => total + item.text.length, 0),
      billableCharacters: items.reduce((total, item) => total + item.text.length, 0) * targets.length,
      items: items.map((item, index) => ({
        index,
        key: item.key,
        maxCharacters: item.max,
        characters: item.text.length,
        words: item.text.trim().split(/\s+/u).filter(Boolean).length,
        text: item.text
      }))
    })}`
  );
  const translated = await translateTexts(
    items.map((item) => item.text),
    {
      from: definition.baseLocale,
      to: targets,
      terms: [definition.name],
      trace,
      maxBatchCharacters: MAX_TRANSLATION_BATCH_CHARACTERS
    }
  );

  console.info(
    `[translation] ${JSON.stringify({
      event: "submission-complete",
      trace,
      itemCount: items.length,
      targetCount: targets.length
    })}`
  );

  const translations = new Map(
    [...translated].map(([locale, texts]) => [
      locale,
      new Map(
        items.map((item, index) => [
          item.key,
          fitTranslation(item, texts[index])
        ])
      )
    ])
  );

  return applyTranslations(definition, translations);
};