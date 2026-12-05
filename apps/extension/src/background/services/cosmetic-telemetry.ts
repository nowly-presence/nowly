import { redeemFingerprint } from "@nowly/shared/redeem-codes";
import { trackProduct } from "@/background/telemetry";
import { EQUIPPED_PACKAGES_KEY } from "@/lib/cosmetics/equipped-packages";

const ids = (value: unknown): string[] => (Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []);

export const cosmeticName = (slug: string): string =>
  slug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);

export const equipChanges = (before: unknown, after: unknown): {
  enabled: string[];
  disabled: string[];
} => {
  const was = ids(before);
  const now = ids(after);

  return {
    enabled: now.filter((id) => !was.includes(id)),
    disabled: was.filter((id) => !now.includes(id))
  };
};

export const trackEquipChange = (changes: Record<string, chrome.storage.StorageChange>): void => {
  const change = changes[EQUIPPED_PACKAGES_KEY];

  if (!change) return;

  const { enabled, disabled } = equipChanges(change.oldValue, change.newValue);

  for (const [name, slugs] of [
    ["cosmetic_enabled", enabled],
    ["cosmetic_disabled", disabled]
  ] as const) {
    for (const slug of slugs) {
      const cosmetic = cosmeticName(slug);

      if (cosmetic) void trackProduct({
        name,
        source: "extension",
        data: { cosmetic }
      });
    }
  }
};

export const trackRedeem = async (code: string): Promise<void> => {
  await trackProduct({
    name: "redeem_code_used",
    source: "extension",
    data: { code: await redeemFingerprint(code) }
  });
};

export const trackAdventDoor = (key: string): void => {
  const day = Number(/^avent-\d{4}-(\d{2})$/.exec(key)?.[1]);

  if (day >= 1 && day <= 24) void trackProduct({
    name: "advent_door_opened",
    source: "extension",
    data: { day }
  });
};