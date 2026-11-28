import { serverEnv } from "@nowly/env/server";
import { z } from "zod";
import { waitForTurn } from "./pacing";

const TRANSLATE_URL = "https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&textType=html";
// Request limits of the Translator API, characters being counted once per target.
const MAX_REQUEST_CHARACTERS = 50_000;
const MAX_REQUEST_ELEMENTS = 1_000;
const TIMEOUT_MS = 15_000;
const ATTEMPTS = 4;
const RETRY_DELAY_MS = 2_000;
const MAX_RETRY_AFTER_MS = 60_000;

const ResultSchema = z.array(z.object({ translations: z.array(z.object({ text: z.string() })) }));

export const hasTranslator = (): boolean => Boolean(serverEnv.AZURE_TRANSLATOR_KEY);

const chunk = (texts: string[], targets: number): string[][] => {
  const limit = Math.floor(MAX_REQUEST_CHARACTERS / targets);
  const chunks: string[][] = [];
  let size = 0;

  for (const text of texts) {
    if (text.length > limit) throw new Error("A text is too long to be translated.");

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
  const seconds = Number(response.headers.get("retry-after"));
  return seconds > 0 ? Math.min(seconds * 1_000, MAX_RETRY_AFTER_MS) : RETRY_DELAY_MS * attempt;
};

const send = async (url: string, texts: string[]): Promise<unknown> => {
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Ocp-Apim-Subscription-Key": serverEnv.AZURE_TRANSLATOR_KEY ?? ""
      },
      body: JSON.stringify(texts.map((text) => ({ Text: text }))),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });

    if (response.ok) return response.json();

    const retryable = response.status === 429 || response.status >= 500;

    if (!retryable || attempt === ATTEMPTS) throw new Error(`Azure Translator answered ${response.status}`);

    await new Promise((resolve) => setTimeout(resolve, retryDelay(response, attempt)));
  }
};

/** Translates HTML fragments. The result holds, for each text, one translation per target in the order of `to`. */
export const translateHtml = async (texts: string[], from: string, to: string[], maxWaitMs?: number): Promise<string[][]> => {
  if (!texts.length || !to.length) return texts.map(() => []);

  const url = `${TRANSLATE_URL}&${new URLSearchParams([
    ["from", from],
    ...to.map((language) => ["to", language])
  ])}`;
  const results: string[][] = [];

  for (const batch of chunk(texts, to.length)) {
    await waitForTurn(batch.join("").length * to.length, maxWaitMs);

    const parsed = ResultSchema.safeParse(await send(url, batch));

    if (!parsed.success || parsed.data.length !== batch.length || parsed.data.some((item) => item.translations.length !== to.length)) {
      throw new Error("Azure Translator returned an incomplete answer");
    }

    results.push(...parsed.data.map((item) => item.translations.map((translation) => translation.text)));
  }

  return results;
};