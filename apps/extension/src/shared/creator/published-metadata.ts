import type { CreatorDefinition } from "@nowly/presence-creator/creator-schema";

type Texts = Record<string, string>;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

const textsOf = (value: unknown): Texts | null => {
  if (!isRecord(value)) return null;

  const entries = Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string");
  return entries.length > 0 ? Object.fromEntries(entries) : null;
};

const featuresOf = (value: unknown): Texts[] | null => {
  if (!isRecord(value)) return null;

  const lists = Object.entries(value).filter(
    (entry): entry is [string, string[]] => Array.isArray(entry[1]) && entry[1].every((item) => typeof item === "string")
  );

  const count = lists[0]?.[1].length ?? 0;

  if (count === 0 || lists.some(([, items]) => items.length !== count)) return null;

  return Array.from({ length: count }, (_, index) => Object.fromEntries(lists.map(([locale, items]) => [locale, items[index]])));
};

export const overlayPublishedMetadata = (definition: CreatorDefinition, metadata: unknown): CreatorDefinition => {
  if (!isRecord(metadata)) return definition;

  const domains =
    Array.isArray(metadata.url) && metadata.url.length > 0 && metadata.url.every((item) => typeof item === "string") ? (metadata.url as string[]) : null;
  const color = typeof metadata.color === "string" && /^#[0-9a-fA-F]{6}$/.test(metadata.color) ? metadata.color : null;
  const description = textsOf(metadata.description);
  const longDescription = textsOf(metadata.longDescription);
  const features = featuresOf(metadata.features);

  return {
    ...definition,
    ...(domains ? { domains } : {}),
    ...(color ? { color } : {}),
    ...(description ? { description } : {}),
    ...(longDescription ? { longDescription } : {}),
    ...(features ? { features } : {})
  } as CreatorDefinition;
};