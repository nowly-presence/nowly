import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";

export const PACKAGE_STARTS_KEY = "cosmeticPackageStarts";
export const MAX_UNFINISHED_STARTS = 3;
export const HEALTHY_AFTER_MS = 4000;

export type PackageStarts = Record<string, number>;

const hash = (text: string): string => {
  let value = 5381;

  for (let index = 0; index < text.length; index += 1) value = (value * 33 + text.charCodeAt(index)) >>> 0;

  return value.toString(36);
};

export const fingerprintOf = ({ manifest, files }: CosmeticPackage): string => `${manifest.id}:${hash(files["script.js"] ?? "")}`;

export const readStarts = (stored: unknown): PackageStarts =>
  typeof stored === "object" && stored !== null
    ? Object.fromEntries(Object.entries(stored).filter((entry): entry is [string, number] => typeof entry[1] === "number"))
    : {};

export const isCrashing = (starts: PackageStarts, pack: CosmeticPackage): boolean => (starts[fingerprintOf(pack)] ?? 0) >= MAX_UNFINISHED_STARTS;

export const markStarted = (starts: PackageStarts, packages: CosmeticPackage[]): PackageStarts => ({
  ...starts,
  ...Object.fromEntries(
    packages.map((pack) => [
      fingerprintOf(pack),
      (starts[fingerprintOf(pack)] ?? 0) + 1
    ])
  )
});

export const markHealthy = (starts: PackageStarts, packages: CosmeticPackage[]): PackageStarts => {
  const healthy = new Set(packages.map(fingerprintOf));
  return Object.fromEntries(Object.entries(starts).filter(([key]) => !healthy.has(key)));
};