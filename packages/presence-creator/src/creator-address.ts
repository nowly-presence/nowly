import { looksLikeIdentifier } from "./creator-path-pattern";
import type { CreatorSource } from "./creator-types";

export const ADDRESS_SEGMENT_MAX = 10;
export const ADDRESS_QUERY_NAME_MAX = 60;

export type AddressSource = Extract<
  CreatorSource,
  {
    kind: "addressSegment" | "addressQuery";
  }
>;

export const isAddressSource = (source: CreatorSource): source is AddressSource => source.kind === "addressSegment" || source.kind === "addressQuery";

const decode = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export const readAddressPart = (href: string, source: AddressSource): string | undefined => {
  if (!URL.canParse(href)) return undefined;

  const url = new URL(href);

  if (source.kind === "addressQuery") return url.searchParams.get(source.name) || undefined;

  const value = url.pathname.split("/").filter(Boolean)[source.index - 1];
  return value ? decode(value) : undefined;
};

export const addressSourceValid = (source: AddressSource): boolean =>
  source.kind === "addressSegment"
    ? Number.isInteger(source.index) && source.index >= 1 && source.index <= ADDRESS_SEGMENT_MAX
    : source.name.trim().length > 0 && source.name.length <= ADDRESS_QUERY_NAME_MAX;

export type AddressSplit = {
  prefix: string;
  parts: {
    index: number;
    name: string;
  }[];
};

export const splitAtIdentifiers = (pathname: string): AddressSplit => {
  const segments = pathname.split("/").filter(Boolean);

  const first = segments.findIndex(looksLikeIdentifier);

  if (first === -1) return {
    prefix: pathname,
    parts: []
  };

  const parts = segments.flatMap((segment, index) => (looksLikeIdentifier(segment) ? [{ index: index + 1 }] : []));

  return {
    prefix: `/${segments.slice(0, first).join("/")}${first > 0 ? "/" : ""}`,
    parts: parts.map((part, position) => ({
      ...part,
      name: position === 0 ? "id" : `id${position + 1}`
    }))
  };
};