import { looksLikeIdentifier, userRegExp } from "./creator-path-pattern";

export type PathPartRule = "exact" | "text" | "number";

export const PATH_PART_RULES: readonly PathPartRule[] = ["exact", "text", "number"];

const RULE_SOURCE: Record<Exclude<PathPartRule, "exact">, string> = {
  text: "[^/]+",
  number: "[0-9]+"
};

const escapeText = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

export const pathParts = (pathname: string): string[] => pathname.split("/").filter(Boolean);

export const defaultPartRules = (parts: string[]): PathPartRule[] =>
  parts.map((part) => (/^\d+$/.test(part) ? "number" : looksLikeIdentifier(part) ? "text" : "exact"));

export const buildPathRegex = (parts: string[], rules: PathPartRule[], nothingAfter: boolean): string => {
  const body = parts.map((part, index) => {
    const rule = rules[index] ?? "exact";
    return rule === "exact" ? escapeText(part) : RULE_SOURCE[rule];
  });

  if (body.length === 0) return nothingAfter ? "^/$" : "^/";

  return `^/${body.join("/")}${nothingAfter ? "/?$" : ""}`;
};

export const regexMatchesPath = (source: string, pathname: string): boolean => {
  try {
    return userRegExp(source).test(pathname);
  } catch {
    return false;
  }
};

export type ParsedPathRegex = {
  parts: string[];
  rules: PathPartRule[];
  nothingAfter: boolean;
};

const SAMPLE_BY_RULE: Record<Exclude<PathPartRule, "exact">, string> = {
  text: "text",
  number: "1"
};

const MARK = "\u0000";
const LITERAL = /^(?:[^.*+?^${}()|[\]\\]|\\[.*+?^${}()|[\]\\])+$/;

export const parsePathRegex = (source: string): ParsedPathRegex | null => {
  if (source === "^/$") return {
    parts: [],
    rules: [],
    nothingAfter: true
  };
  if (source === "^/") return {
    parts: [],
    rules: [],
    nothingAfter: false
  };
  if (!source.startsWith("^/")) return null;

  const nothingAfter = source.endsWith("/?$");
  const body = source
    .slice(2, nothingAfter ? -3 : undefined)
    .replaceAll("[^/]+", MARK)
    .replaceAll("[0-9]+", `${MARK}n`);
  const parts: string[] = [];
  const rules: PathPartRule[] = [];

  for (const segment of body.split("/")) {
    if (segment === MARK) {
      parts.push(SAMPLE_BY_RULE.text);
      rules.push("text");
    } else if (segment === `${MARK}n`) {
      parts.push(SAMPLE_BY_RULE.number);
      rules.push("number");
    } else if (LITERAL.test(segment)) {
      parts.push(segment.replace(/\\(.)/g, "$1"));
      rules.push("exact");
    } else return null;
  }

  return { parts, rules, nothingAfter };
};