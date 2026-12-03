const HOLE = /^\[(\.\.\.)?\w+\]$/;
const ANY_SEGMENT = "[^/]+";
const REST_SEGMENTS = "[^/]+(?:/[^/]+)*";
const CATCH_ALL_SAMPLES = ["/", "/a", "/a/b", "/a/b/c"];

const patternSegments = (pattern: string): string[] => pattern.trim().split("/").filter(Boolean);

const escapeLiteral = (value: string): string => value.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

export const isValidPathPattern = (pattern: string): boolean => {
  const segments = patternSegments(pattern);

  return segments.every((segment, index) => {
    if (!/[[\]]/.test(segment)) return true;

    return HOLE.test(segment) && (!segment.startsWith("[...") || index === segments.length - 1);
  });
};

export const patternToRegExp = (pattern: string): RegExp => {
  const body = patternSegments(pattern)
    .map((segment) => (HOLE.test(segment) ? (segment.startsWith("[...") ? REST_SEGMENTS : ANY_SEGMENT) : escapeLiteral(segment)))
    .join("/");

  return new RegExp(`^/${body}/?$`);
};

export const userRegExp = (source: string): RegExp => new RegExp(source.trim(), "i");

export const isValidPathRegExp = (source: string): boolean => {
  try {
    userRegExp(source);
    return true;
  } catch {
    return false;
  }
};

export const pathMatcher = (mode: "pattern" | "regex", path: string): RegExp | null => {
  if (mode === "pattern") return isValidPathPattern(path) ? patternToRegExp(path) : null;

  return isValidPathRegExp(path) ? userRegExp(path) : null;
};

export const catchesEveryPath = (mode: "pattern" | "regex", path: string): boolean => {
  const matcher = pathMatcher(mode, path);
  return matcher !== null && CATCH_ALL_SAMPLES.every((sample) => matcher.test(sample));
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LONG_MIXED = /^[A-Za-z0-9_]{11,}$/;

export const looksLikeIdentifier = (segment: string): boolean =>
  /^\d+$/.test(segment) || UUID.test(segment) || (LONG_MIXED.test(segment) && /\d/.test(segment) && /[A-Za-z]/.test(segment));

export const suggestPathPattern = (pathname: string): {
  pattern: string;
  holes: number;
} => {
  let holes = 0;
  const segments = pathname.split("/").map((segment) => {
    if (!looksLikeIdentifier(segment)) return segment;

    holes += 1;
    return holes === 1 ? "[id]" : `[id${holes}]`;
  });

  return {
    pattern: segments.join("/"),
    holes
  };
};