import { URL_SOURCE } from "./protect";

// Quote, heading, list and task markers, with the spaces around them.
const LINE_PREFIX = /^(?:\s*(?:>|#{1,6}(?=\s)|[-*+](?=\s)|\d{1,9}[.)](?=\s)|\[[ xX]\](?=\s)))*\s*/;
const FENCE = /^\s*(?:>\s*)*(?:```|~~~)/;
const INDENTED_CODE = /^(?: {4}|\t)(?!\s*(?:[-*+]|\d+[.)])\s)/;
const REFERENCE = /^\s*\[[^\]]+\]:\s/;
const CODE_SPAN = /`[^`]*`/g;
const TARGETS = new RegExp(`\\]\\([^)]*\\)|${URL_SOURCE}`, "g");
const LINKS = /\[[^[\]]*\]\(/g;
const EMPHASIS = /\*\*(?=\S).+?(?<=\S)\*\*|__(?=\S).+?(?<=\S)__|~~(?=\S).+?(?<=\S)~~/g;
const MARKERS = /[*_~|[\]`]/g;

/** What a translation must keep: code, link targets, links, closed emphasis and the number of markers. */
const signature = (line: string): string => {
  const rest = line.replace(CODE_SPAN, "");
  return JSON.stringify([
    (line.match(CODE_SPAN) ?? []).sort(),
    (rest.match(TARGETS) ?? []).sort(),
    rest.match(LINKS)?.length ?? 0,
    rest.match(EMPHASIS)?.length ?? 0,
    rest.match(MARKERS)?.length ?? 0
  ]);
};

/**
 * Splits Markdown into the texts to translate, one per line.
 *
 * ponytail: a hard wrapped paragraph is translated line by line. Join wrapped
 * lines if such content gets published.
 */
export const splitMarkdown = (content: string) => {
  const lines = content.split(/\r?\n/);
  const texts: Array<{
    line: number;
    prefix: string;
    body: string;
  }> = [];
  let fenced = false;

  lines.forEach((line, index) => {
    if (FENCE.test(line)) {
      fenced = !fenced;
      return;
    }

    if (fenced || INDENTED_CODE.test(line) || REFERENCE.test(line)) return;

    const prefix = LINE_PREFIX.exec(line)?.[0] ?? "";
    const body = line.slice(prefix.length);

    if (/\p{L}/u.test(body)) texts.push({
      line: index,
      prefix,
      body
    });
  });

  return {
    segments: texts.map((text) => text.body),
    /** Rebuilds the content, or returns null when a translation lost or changed some Markdown. */
    join: (translations: string[]): string | null => {
      const next = [...lines];

      for (const [index, text] of texts.entries()) {
        const translation = translations[index]?.trim();

        if (!translation || translation.includes("\n") || signature(translation) !== signature(text.body)) return null;

        next[text.line] = text.prefix + translation;
      }

      return next.join("\n");
    }
  };
};