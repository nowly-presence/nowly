import { useEffect, useState } from "react";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { DISPLAYED_DECORS_KEY, EQUIPPED_PACKAGES_KEY, PACKAGES_KEY, readEquippedPackages, VARIANTS_KEY } from "@/lib/cosmetics/equipped-packages";

const KEYS = [PACKAGES_KEY, EQUIPPED_PACKAGES_KEY, DISPLAYED_DECORS_KEY, VARIANTS_KEY];
const NONE: CosmeticPackage[] = [];

export const useEquippedPackages = (decors: boolean): CosmeticPackage[] => {
  const [packages, setPackages] = useState<CosmeticPackage[]>(NONE);

  useEffect(() => {
    let shown = "";
    const load = async () => {
      const next = readEquippedPackages(await chrome.storage.local.get(KEYS), { decors });
      const key = JSON.stringify(next);

      if (key === shown) return;

      shown = key;
      setPackages(next.length === 0 ? NONE : next);
    };
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && KEYS.some((key) => key in changes)) void load();
    };
    void load();
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, [decors]);

  return packages;
};