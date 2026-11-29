import { claimCosmetic, fetchOfferStates, refreshCurrentOffers, syncCosmeticLocker } from "@/background/services/cosmetics";
import type { MockHandlers } from "@/preview/mock-handlers";

export const createCosmeticMockHandlers = (): MockHandlers => ({
  COSMETIC_OFFER_STATES: ({ keys }) => fetchOfferStates(keys),
  COSMETIC_CLAIM: ({ key }) => claimCosmetic(key),
  COSMETIC_CURRENT: () => refreshCurrentOffers(),
  COSMETIC_SYNC: () => syncCosmeticLocker()
});