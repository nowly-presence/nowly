import { serverEnv } from "@nowly/env/server";
import { z } from "zod";
import { waitForTurn } from "./pacing";

const TRANSLATE_URL = "https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&textType=html";
// Request limits of the Translator API, characters being counted once per target.
const MAX_REQUEST_CHARACTERS = 50_000;
const MAX_REQUEST_ELEMENTS = 1_000;
const TIMEOUT_MS = 15_000;
const ATTEMPTS = 4;
const RETRY_DELAY_MS = 30_000;
const MAX_RETRY_AFTER_MS = 120_000;

const ResultSchema = z.array(z.object({ translations: z.array(z.object({ text: z.string() })) }));

export type TranslationTrace = {
  source: string;
  id: string;
  name?: string;
};

const log = (event: string, details: Record<string, unknown>): void => {
  console.info(`[translation] ${JSON.stringify({ event, ...details })}`);
};

export const hasTranslator = (): boolean => Boolean(serverEnv.AZURE_TRANSLATOR_KEY);

const chunk = (texts: string[], targets: number, maxBatchCharacters: number): string[][] => {
  const limit = Math.floor(Math.min(MAX_REQUEST_CHARACTERS, maxBatchCharacters) / targets);
  const chunks: string[][] = [];
  let size = 0;

  for (const text of texts) {
    if (text.length > limit) throw new Error("A text is too long to fit the translation request budget.");

    if (!chunks.length || size + text.length > limit || chunks[chunks.length - 1].length === MAX_REQUEST_ELEMENTS) {
      chunks.push([]);
      size = 0;
    }

    chunks[chunks.length - 1].push(text);
    size += text.length;
  }

  return chunks;
};

const retryDelay = (response: Response, attempt: number): number => {
  const retryAfter = response.headers.get("retry-after");
  const seconds = Number(retryAfter);
  const retryAt = retryAfter && !Number.isNaN(Date.parse(retryAfter)) ? Date.parse(retryAfter) : 0;
  const retryAfterMs = seconds > 0 ? seconds * 1_000 : retryAt > 0 ? retryAt - Date.now() : 0;
  const backoffMs = RETRY_DELAY_MS * 2 ** (attempt - 1);

  return Math.min(retryAfterMs > 0 ? retryAfterMs : backoffMs, MAX_RETRY_AFTER_MS);
};

const send = async (url: string, texts: string[], context: {
  trace?: TranslationTrace;
  from: string;
  to: string[];
  batch: number;
  batches: number;
  firstTextIndex: number;
  billableCharacters: number;
  maxWaitMs?: number;
}): Promise<unknown> => {
  for (let attempt = 1; ; attempt += 1) {
    const payload = texts.map((text) => ({ Text: text }));

    const queuedAt = Date.now();
    log("queued", {
      trace: context.trace,
      batch: context.batch,
      batches: context.batches,
      attempt,
      firstTextIndex: context.firstTextIndex,
      itemCount: texts.length,
      billableCharacters: context.billableCharacters,
      maxWaitMs: context.maxWaitMs ?? null
    });

    try {
      await waitForTurn(context.billableCharacters, context.maxWaitMs);
    } catch (error) {
      log("queue-error", {
        trace: context.trace,
        batch: context.batch,
        batches: context.batches,
        attempt,
        waitMs: Date.now() - queuedAt,
        error: error instanceof Error ? { name: error.name, message: error.message } : String(error)
      });
      throw error;
    }

    log("queue-released", {
      trace: context.trace,
      batch: context.batch,
      batches: context.batches,
      attempt,
      waitMs: Date.now() - queuedAt
    });

    const startedAt = Date.now();
    log("request", {
      ...context,
      attempt,
      timeoutMs: TIMEOUT_MS,
      textCount: texts.length,
      firstTextIndex: context.firstTextIndex,
      targetCount: context.to.length,
      charactersPerTarget: texts.reduce((total, text) => total + text.length, 0),
      billableCharacters: texts.reduce((total, text) => total + text.length, 0) * context.to.length,
      texts: texts.map((text, index) => ({
        index,
        characters: text.length,
        words: text.trim().split(/\s+/u).filter(Boolean).length,
        text
      })),
      payload
    });

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Ocp-Apim-Subscription-Key": serverEnv.AZURE_TRANSLATOR_KEY ?? ""
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(TIMEOUT_MS)
      });

      const responseBody = await response.text();

      const elapsedMs = Date.now() - startedAt;
      const diagnosticHeaders = Object.fromEntries(
        ["retry-after", "x-requestid", "x-metered-usage", "apim-request-id"].flatMap((name) => {
          const value = response.headers.get(name);
          return value ? [[name, value]] : [];
        })
      );

      if (response.ok) {
        let body: unknown;

        try {
          body = JSON.parse(responseBody) as unknown;
        } catch {
          log("invalid-json-response", {
            ...context,
            attempt,
            status: response.status,
            elapsedMs,
            headers: diagnosticHeaders,
            responseBody
          });
          throw new Error("Azure Translator returned invalid JSON");
        }

        log("response", {
          ...context,
          attempt,
          status: response.status,
          elapsedMs,
          headers: diagnosticHeaders,
          responseBody
        });
        return body;
      }

      const retryable = response.status === 429 || response.status >= 500;
      const delayMs = retryable && attempt < ATTEMPTS ? retryDelay(response, attempt) : null;
      log("http-error", {
        ...context,
        attempt,
        status: response.status,
        elapsedMs,
        headers: diagnosticHeaders,
        responseBody,
        retryable,
        retryInMs: delayMs
      });

      if (!retryable || attempt === ATTEMPTS) throw new Error(`Azure Translator answered ${response.status}`);

      await new Promise((resolve) => setTimeout(resolve, delayMs ?? 0));
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Azure Translator answered ")) throw error;

      log("request-error", {
        ...context,
        attempt,
        elapsedMs: Date.now() - startedAt,
        error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : String(error)
      });
      throw error;
    }
  }
};

/** Translates HTML fragments. The result holds, for each text, one translation per target in the order of `to`. */
export const translateHtml =
  async (texts: string[], from: string, to: string[], maxWaitMs?: number, trace?: TranslationTrace, maxBatchCharacters = MAX_REQUEST_CHARACTERS): Promise<
    string[][]
  > => {
    if (!texts.length || !to.length) return texts.map(() => []);

    const url = `${TRANSLATE_URL}&${new URLSearchParams([
      ...(from === "auto" ? [] : [["from", from] as [string, string]]),
      ...to.map((language) => ["to", language])
    ])}`;
    const results: string[][] = [];

    const batches = chunk(texts, to.length, maxBatchCharacters);

    let firstTextIndex = 0;

    for (const [index, batch] of batches.entries()) {
      const queuedCharacters = batch.join("").length * to.length;
      const parsed = ResultSchema.safeParse(
        await send(url, batch, {
          trace,
          from,
          to,
          batch: index + 1,
          batches: batches.length,
          firstTextIndex,
          billableCharacters: queuedCharacters,
          maxWaitMs
        })
      );

      if (!parsed.success || parsed.data.length !== batch.length || parsed.data.some((item) => item.translations.length !== to.length)) {
        log("incomplete-answer", {
          trace,
          batch: index + 1,
          expectedTexts: batch.length,
          actualTexts: parsed.success ? parsed.data.length : null,
          expectedTargets: to.length,
          validationError: parsed.success ? null : parsed.error.message
        });
        throw new Error("Azure Translator returned an incomplete answer");
      }

      log("batch-translated", {
        trace,
        batch: index + 1,
        firstTextIndex,
        items: parsed.data.map((item, itemIndex) => ({
          index: itemIndex,
          translations: item.translations.map((translation, targetIndex) => ({
            locale: to[targetIndex],
            text: translation.text
          }))
        }))
      });
      results.push(...parsed.data.map((item) => item.translations.map((translation) => translation.text)));
      firstTextIndex += batch.length;
    }

    return results;
  };