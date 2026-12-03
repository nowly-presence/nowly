import { claimCosmetic, fetchOfferStates, refreshCurrentOffers, syncCosmeticLocker, type RedeemOutcome } from "@/background/services/cosmetics";
import { buildMockOwnedItem, buildVariantDemoPackage } from "@/preview/mock-cosmetic-variants";
import type { MockHandlers } from "@/preview/mock-handlers";
import { PACKAGES_KEY } from "@/lib/cosmetics/equipped-packages";
import { addOwned, LOCKER_KEY, parseLocker } from "@/shared/cosmetic-locker";
import { normalizeRedeemCode } from "@nowly/shared/redeem-codes";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";

const REDEEM_PACKS = ["theme-aurora", "theme-synthwave"];

const loadRedeemPacks = async (): Promise<CosmeticPackage[]> => {
  const loaded = await Promise.all(
    REDEEM_PACKS.map((id) =>
      fetch(`/__fixtures/cosmetics/${id}.json`)
        .then((response) => (response.ok ? (response.json() as Promise<CosmeticPackage>) : null))
        .catch(() => null)
    )
  );
  const found = loaded.flatMap((pack) => (pack ? [pack] : []));

  return found.length > 0 ? found : [buildVariantDemoPackage()];
};

const redeemMock = async (code: string): Promise<RedeemOutcome> => {
  const normalized = normalizeRedeemCode(code);

  if (normalized.startsWith("SLOW")) return {
    ok: false,
    error: "RATE_LIMITED"
  };

  if (!normalized.startsWith("NOWLY")) return {
    ok: false,
    error: "INVALID_CODE"
  };

  const packs = await loadRedeemPacks();

  const stored = (await chrome.storage.local.get(PACKAGES_KEY))[PACKAGES_KEY] ?? {};
  const items = packs.map((pack, index) => ({
    item: buildMockOwnedItem(pack),
    alreadyOwned: index > 0 && packs.length > 2
  }));

  const locker = items.reduce(
    (current, { item }) =>
      addOwned(current, {
        key: `redeem-${item.id}`,
        item,
        receipt: null,
        claimedAt: new Date().toISOString()
      }),
    parseLocker((await chrome.storage.local.get(LOCKER_KEY))[LOCKER_KEY])
  );
  await chrome.storage.local.set({
    [PACKAGES_KEY]: { ...stored, ...Object.fromEntries(packs.map((pack) => [pack.manifest.id, pack])) },
    [LOCKER_KEY]: locker
  });
  return {
    ok: true,
    items
  };
};

export const createCosmeticMockHandlers = (): MockHandlers => ({
  COSMETIC_OFFER_STATES: ({ keys }) => fetchOfferStates(keys),
  COSMETIC_CLAIM: ({ key }) => claimCosmetic(key),
  COSMETIC_REDEEM: ({ code }) => redeemMock(code),
  COSMETIC_CURRENT: () => refreshCurrentOffers(),
  COSMETIC_SYNC: () => syncCosmeticLocker()
});