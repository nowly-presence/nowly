import { cosmeticItemSchema, type CosmeticItem } from "@nowly/shared/cosmetic-offers";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";

export const LOCKER_KEY = "cosmeticLocker";
export const DECORS_KEY = "cosmeticDecors";
export const GIFTS_KEY = "cosmeticGifts";

export type OwnedCosmetic = {
  key: string;
  item: CosmeticItem;
  receipt: string | null;
  claimedAt: string;
};

export type CosmeticLocker = {
  owned: OwnedCosmetic[];
  seen: string[];
};

export type CosmeticGift = {
  key: string;
  title: Record<string, string>;
};

export const EMPTY_LOCKER: CosmeticLocker = {
  owned: [],
  seen: []
};

const EXCLUSIVE_SLOTS = ["theme", "ambience"];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

const parseOwned = (value: unknown): OwnedCosmetic | null => {
  if (!isRecord(value) || typeof value.key !== "string" || typeof value.claimedAt !== "string") return null;

  const item = cosmeticItemSchema.safeParse(value.item);

  return item.success
    ? { key: value.key, item: item.data, receipt: typeof value.receipt === "string" ? value.receipt : null, claimedAt: value.claimedAt }
    : null;
};

export const parseLocker = (value: unknown): CosmeticLocker => {
  if (!isRecord(value)) return EMPTY_LOCKER;

  const owned = Array.isArray(value.owned) ? value.owned.flatMap((entry) => parseOwned(entry) ?? []) : [];
  const seen = Array.isArray(value.seen) ? value.seen.filter((key): key is string => typeof key === "string") : [];

  return { owned, seen };
};

export const addOwned = (locker: CosmeticLocker, entry: OwnedCosmetic): CosmeticLocker => {
  const kept = locker.owned.filter(({ key }) => key !== entry.key);

  const previous = locker.owned.find(({ key }) => key === entry.key);
  return {
    ...locker,
    owned: [
      ...kept,
      {
        ...entry,
        receipt: entry.receipt ?? previous?.receipt ?? null
      }
    ]
  };
};

export const mergeServerLocker = (
  locker: CosmeticLocker,
  claims: {
    key: string;
    item: CosmeticItem;
    claimedAt: string;
  }[]
): CosmeticLocker =>
  claims.reduce(
    (current, claim) =>
      addOwned(current, {
        ...claim,
        receipt: null
      }),
    locker
  );

export const markSeen = (locker: CosmeticLocker, key: string): CosmeticLocker =>
  locker.seen.includes(key) ? locker : { ...locker, seen: [...locker.seen, key] };

export const ownedItems = (locker: CosmeticLocker): CosmeticItem[] => {
  const items = new Map<string, CosmeticItem>();

  for (const { item } of locker.owned) {
    const known = items.get(item.slug);

    if (!known || known.version < item.version) items.set(item.slug, item);
  }

  return [...items.values()];
};

export const openedKeys = (locker: CosmeticLocker): Set<string> => new Set(locker.owned.map(({ key }) => key));

export const receiptsOf = (locker: CosmeticLocker): string[] => locker.owned.flatMap(({ receipt }) => (receipt ? [receipt] : []));

export const toggleEquipped = (equipped: string[], slug: string, packages: Record<string, CosmeticPackage | undefined>): string[] => {
  if (equipped.includes(slug)) return equipped.filter((other) => other !== slug);

  const slot = packages[slug]?.manifest.slot;
  const kept = slot && EXCLUSIVE_SLOTS.includes(slot) ? equipped.filter((other) => packages[other]?.manifest.slot !== slot) : equipped;
  return [...kept, slug];
};

export const isPackageCurrent = (
  item: CosmeticItem,
  stored: {
    installed: boolean;
    version: unknown;
    sha256: unknown;
  }
): boolean => stored.installed && stored.version === item.version && stored.sha256 === item.package.sha256;

export const chooseVariant = (choices: Record<string, string>, slug: string, variantId: string): Record<string, string> => {
  if (choices[slug] !== variantId) return {
    ...choices,
    [slug]: variantId
  };

  return Object.fromEntries(Object.entries(choices).filter(([other]) => other !== slug));
};

export const textIn = (texts: Record<string, string>, locale: string): string => texts[locale] ?? texts.en ?? Object.values(texts)[0] ?? "";