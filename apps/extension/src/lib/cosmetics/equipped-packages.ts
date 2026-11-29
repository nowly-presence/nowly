import { COSMETIC_LIBRARY_VERSION, cosmeticPackageSchema, type CosmeticPackage } from "@nowly/shared/cosmetic-packages";

export const PACKAGES_KEY = "cosmeticPackages";
export const EQUIPPED_PACKAGES_KEY = "equippedPackages";
export const DISPLAYED_DECORS_KEY = "cosmeticDecors";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const idsOf = (value: unknown): string[] => (Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []);

export const readEquippedPackages = (stored: Record<string, unknown>, {
  decors = false
}: {
  decors?: boolean;
} = {}): CosmeticPackage[] => {
  const packages = stored[PACKAGES_KEY];

  if (!isRecord(packages)) return [];

  const ids = [...new Set([...idsOf(stored[EQUIPPED_PACKAGES_KEY]), ...(decors ? idsOf(stored[DISPLAYED_DECORS_KEY]) : [])])];

  return ids.flatMap((id) => {
    if (!Object.hasOwn(packages, id)) return [];

    const parsed = cosmeticPackageSchema.safeParse(packages[id]);

    return parsed.success && parsed.data.manifest.id === id && parsed.data.manifest.library <= COSMETIC_LIBRARY_VERSION ? [parsed.data] : [];
  });
};