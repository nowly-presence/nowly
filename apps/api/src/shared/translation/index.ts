import { translateHtml, type TranslationTrace } from "./azure";
import { fromTranslationHtml, toTranslationHtml } from "./protect";

export { hasTranslator } from "./azure";
export type { TranslationTrace } from "./azure";
export { splitMarkdown } from "./markdown";

/** Batch budget allocated to Nowly when sharing Azure's free-tier hourly quota. */
export const MAX_TRANSLATION_BATCH_CHARACTERS = 20_000;

/**
 * Every interface locale ("pt-BR", "ja-JP", "en") maps to the Azure code of its
 * language, checked against the /languages endpoint. Azure's "pt" is Brazilian.
 */
const languageCode = (locale: string): string => locale.split("-")[0];

type TranslateOptions<Locale extends string> = {
  from: string;
  to: Locale[];
  /** Names to keep as written, besides the product names. */
  terms?: string[];
  /** Fails instead of queuing longer than this behind other translations. */
  maxWaitMs?: number;
  /** Adds a correlation label to detailed server logs. */
  trace?: TranslationTrace;
  /** Caps characters across all target languages per request. */
  maxBatchCharacters?: number;
};

/** Translates plain texts into several languages. Each locale gets its translations in the order of `texts`. */
export const translateTexts = async <
  Locale extends string
>(texts: string[], { from, to, terms, maxWaitMs, trace, maxBatchCharacters }: TranslateOptions<Locale>): Promise<Map<Locale, string[]>> => {
  const results = await translateHtml(
    texts.map((text) => toTranslationHtml(text, terms)),
    languageCode(from),
    to.map(languageCode),
    maxWaitMs,
    trace,
    maxBatchCharacters
  );

  return new Map(
    to.map((locale, target) => [
      locale,
      results.map((result) => fromTranslationHtml(result[target]))
    ])
  );
};