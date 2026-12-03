import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CosmeticItem } from "@nowly/shared/cosmetic-offers";
import { localDay } from "@nowly/shared/cosmetic-offers";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import type { ResponseOf } from "@/background/router/contracts";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { EQUIPPED_PACKAGES_KEY, PACKAGES_KEY, readVariantChoices, VARIANTS_KEY } from "@/lib/cosmetics/equipped-packages";
import { sendMessage } from "@/lib/messages";
import { IS_CANARY } from "@/shared/brand";
import { chooseVariant, EMPTY_LOCKER, GIFTS_KEY, LOCKER_KEY, markSeen, openedKeys, ownedItems, parseLocker, toggleEquipped, type CosmeticGift, type CosmeticLocker } from "@/shared/cosmetic-locker";

const VISITS_KEY = "cosmeticVisits";
const MAX_VISITS = 400;
const KEYS = [LOCKER_KEY, EQUIPPED_PACKAGES_KEY, VARIANTS_KEY, PACKAGES_KEY, VISITS_KEY, GIFTS_KEY];

type CosmeticsValue = {
  owned: CosmeticItem[];
  opened: Set<string>;
  itemOf: (key: string) => CosmeticItem | undefined;
  equipped: string[];
  variants: Record<string, string>;
  visits: string[];
  gifts: CosmeticGift[];
  seen: string[];
  packages: Record<string, CosmeticPackage | undefined>;
  developerPreview: boolean;
  claim: (key: string) => Promise<ResponseOf<"COSMETIC_CLAIM">>;
  toggle: (slug: string) => void;
  selectVariant: (slug: string, variantId: string) => void;
  markSeen: (key: string) => void;
};

const CosmeticsContext = createContext<CosmeticsValue>({
  owned: [],
  opened: new Set(),
  itemOf: () => undefined,
  equipped: [],
  variants: {},
  visits: [],
  gifts: [],
  seen: [],
  packages: {},
  developerPreview: false,
  claim: async () => ({
    ok: false,
    error: "NETWORK"
  }),
  toggle: () => undefined,
  selectVariant: () => undefined,
  markSeen: () => undefined
});

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : []);

const giftsOf = (value: unknown): CosmeticGift[] =>
  Array.isArray(value)
    ? value.flatMap((gift: unknown) =>
        typeof gift === "object" &&
        gift !== null &&
        "key" in gift &&
        typeof gift.key === "string" &&
        "title" in gift &&
        typeof gift.title === "object" &&
        gift.title !== null
          ? [
              {
                key: gift.key,
                title: gift.title as Record<string, string>
              }
            ]
          : []
      )
    : [];

export const CosmeticsProvider = ({ children }: {
  children: ReactNode;
}) => {
  const { state: extension } = useExtensionState();
  const [locker, setLocker] = useState<CosmeticLocker>(EMPTY_LOCKER);
  const [equipped, setEquipped] = useState<string[]>([]);
  const [variants, setVariants] = useState<Record<string, string>>({});
  const [packages, setPackages] = useState<Record<string, CosmeticPackage | undefined>>({});
  const [visits, setVisits] = useState<string[]>([]);
  const [gifts, setGifts] = useState<CosmeticGift[]>([]);
  const signedIn = extension.account?.signedIn === true;

  useEffect(() => {
    const apply = (stored: Record<string, unknown>) => {
      if (LOCKER_KEY in stored) setLocker(parseLocker(stored[LOCKER_KEY]));
      if (EQUIPPED_PACKAGES_KEY in stored) setEquipped(strings(stored[EQUIPPED_PACKAGES_KEY]));
      if (VARIANTS_KEY in stored) setVariants(readVariantChoices(stored[VARIANTS_KEY]));
      if (PACKAGES_KEY in stored) setPackages(
        typeof stored[PACKAGES_KEY] === "object" && stored[PACKAGES_KEY] !== null ? (stored[PACKAGES_KEY] as Record<string, CosmeticPackage>) : {}
      );
      if (VISITS_KEY in stored) setVisits(strings(stored[VISITS_KEY]));
      if (GIFTS_KEY in stored) setGifts(giftsOf(stored[GIFTS_KEY]));
    };
    const load = async () => {
      const stored = await chrome.storage.local.get(KEYS);
      apply(stored);
      const day = localDay(new Date());
      const known = strings(stored[VISITS_KEY]);

      if (!known.includes(day)) await chrome.storage.local.set({ [VISITS_KEY]: [...known, day].slice(-MAX_VISITS) });
    };
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== "local") return;

      apply(Object.fromEntries(KEYS.filter((key) => key in changes).map((key) => [key, changes[key].newValue])));
    };
    void load();
    void sendMessage("COSMETIC_CURRENT");
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  useEffect(() => {
    if (signedIn) void sendMessage("COSMETIC_SYNC");
  }, [signedIn]);

  const claim = useCallback((key: string) => sendMessage("COSMETIC_CLAIM", { key }), []);

  const toggle = useCallback((slug: string) => {
    void chrome.storage.local.set({ [EQUIPPED_PACKAGES_KEY]: toggleEquipped(equipped, slug, packages) });
  }, [equipped, packages]);

  const selectVariant = useCallback((slug: string, variantId: string) => {
    void chrome.storage.local.set({
      [VARIANTS_KEY]: chooseVariant(variants, slug, variantId),
      ...(equipped.includes(slug) ? {} : { [EQUIPPED_PACKAGES_KEY]: toggleEquipped(equipped, slug, packages) })
    });
  }, [variants, equipped, packages]);

  const seen = useCallback((key: string) => {
    void chrome.storage.local.get(LOCKER_KEY).then((stored) => chrome.storage.local.set({ [LOCKER_KEY]: markSeen(parseLocker(stored[LOCKER_KEY]), key) }));
  }, []);

  const value = useMemo(() => ({
    owned: ownedItems(locker),
    opened: openedKeys(locker),
    itemOf: (key: string) => locker.owned.find((entry) => entry.key === key)?.item,
    equipped,
    variants,
    visits,
    gifts,
    seen: locker.seen,
    packages,
    developerPreview: IS_CANARY && extension.settings.developerMode === true,
    claim,
    toggle,
    selectVariant,
    markSeen: seen
  }), [locker, equipped, variants, visits, gifts, packages, extension.settings.developerMode, claim, toggle, selectVariant, seen]);

  return (
    <CosmeticsContext.Provider value={value}>
      {children}
    </CosmeticsContext.Provider>
  );
};

export const useCosmetics = (): CosmeticsValue => useContext(CosmeticsContext);