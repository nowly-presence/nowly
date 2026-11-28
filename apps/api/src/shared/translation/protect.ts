// Ends on a character that cannot be the punctuation of the surrounding sentence.
export const URL_SOURCE = "https?://[A-Za-z0-9\\-._~:/?#@!$&*+,;=%()]*[A-Za-z0-9\\-_~/#@$&*+=%]";

const PRODUCT_NAMES = ["Nowly Desktop", "Nowly", "Nolo", "Discord", "Rich Presence", "GitHub", "Chrome", "Firefox", "Edge"];

const PROTECTED = [
  "```[\\s\\S]*?```",
  "`[^`\\n]+`",
  // Markdown link target.
  '\\]\\((?:[^()\\s]|\\([^()\\s]*\\))*(?:\\s+"[^"\\n]*")?\\)',
  URL_SOURCE,
  "\\{[a-zA-Z][a-zA-Z0-9]*\\}",
  // Domain.
  "(?<![A-Za-z0-9@.-])(?:[A-Za-z0-9-]+\\.)+[a-z]{2,}(?![A-Za-z0-9])"
];

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const protectedPattern = (terms: string[]): RegExp => {
  const names = [...PRODUCT_NAMES, ...terms.map((term) => term.trim()).filter(Boolean)].sort((a, b) => b.length - a.length).map(escapeRegExp);
  // ASCII boundaries: a name glued to Japanese or Korean text is still a name.
  return new RegExp([...PROTECTED, `(?<![A-Za-z0-9])(?:${names.join("|")})(?![A-Za-z0-9])`].join("|"), "g");
};

const escapeHtml = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const toTranslationHtml = (text: string, terms: string[] = []): string => {
  let html = "";
  let end = 0;

  for (const match of text.matchAll(protectedPattern(terms))) {
    html += `${escapeHtml(text.slice(end, match.index))}<span class="notranslate">${escapeHtml(match[0])}</span>`;
    end = match.index + match[0].length;
  }

  return (html + escapeHtml(text.slice(end))).replace(/\r?\n/g, "<br>");
};

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " "
};

const decodeEntity = (entity: string, name: string): string => {
  if (!name.startsWith("#")) return ENTITIES[name] ?? entity;

  const code =
    name[1] === "x" || name[1] === "X"
      ? Number.parseInt(name.slice(2), 16)
      : Number(name.slice(1));
  return code <= 0x10ffff ? String.fromCodePoint(code) : entity;
};

// Every "<" of the source is escaped, so any tag left is one added above.
export const fromTranslationHtml = (html: string): string =>
  html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?span[^>]*>/gi, "")
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#\d+|#[xX][0-9a-fA-F]+);/g, decodeEntity);