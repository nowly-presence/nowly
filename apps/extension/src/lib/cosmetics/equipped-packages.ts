import { COSMETIC_LIBRARY_VERSION, cosmeticPackageSchema, type CosmeticPackage } from "@nowly/shared/cosmetic-packages";

export const PACKAGES_KEY = "cosmeticPackages";
export const EQUIPPED_PACKAGES_KEY = "equippedPackages";
export const DISPLAYED_DECORS_KEY = "cosmeticDecors";
export const VARIANTS_KEY = "cosmeticVariants";
const VARIANT_SCOPE = ":root:root:root";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const idsOf = (value: unknown): string[] => (Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []);

export const readVariantChoices = (value: unknown): Record<string, string> =>
  isRecord(value) ? Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string")) : {};

export const withVariant = (pack: CosmeticPackage, variantId: string | undefined): CosmeticPackage => {
  const variant = pack.manifest.variants.find(({ id }) => id === variantId);
  const variables = Object.entries(variant?.variables ?? {});
  const replaced = variant?.files ?? {};

  if (variables.length === 0 && Object.keys(replaced).length === 0) return pack;

  const block = `${VARIANT_SCOPE}{${variables.map(([name, value]) => `${name}:${value}`).join(";")}}`;

  return {
    ...pack,
    files: { ...pack.files, ...replaced, ...(variables.length === 0 ? {} : { "style.css": `${pack.files["style.css"] ?? ""}\n${block}` }) }
  };
};

export const readEquippedPackages = (stored: Record<string, unknown>, {
  decors = false
}: {
  decors?: boolean;
} = {}): CosmeticPackage[] => {
  const packages = stored[PACKAGES_KEY];

  if (!isRecord(packages)) return [];

  const choices = readVariantChoices(stored[VARIANTS_KEY]);
  const ids = [...new Set([...idsOf(stored[EQUIPPED_PACKAGES_KEY]), ...(decors ? idsOf(stored[DISPLAYED_DECORS_KEY]) : [])])];

  return ids.flatMap((id) => {
    if (!Object.hasOwn(packages, id)) return [];

    const parsed = cosmeticPackageSchema.safeParse(packages[id]);

    return parsed.success && parsed.data.manifest.id === id && parsed.data.manifest.library <= COSMETIC_LIBRARY_VERSION
      ? [withVariant(parsed.data, choices[id])]
      : [];
  });
};