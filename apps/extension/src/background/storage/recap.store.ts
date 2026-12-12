import { STORAGE_KEYS } from "@/background/storage/keys";
import { createSerialQueue } from "@/background/storage/serial-queue";
import type { RecapData } from "@/shared/recap";

export type StoredRecap = {
  data: RecapData | null;
  seenYear: number | null;
};

const EMPTY_RECAP: StoredRecap = {
  data: null,
  seenYear: null
};

const queueRecap = createSerialQueue();

export const getStoredRecap = async (): Promise<StoredRecap> => {
  const result = await chrome.storage.local.get(STORAGE_KEYS.recap);
  return { ...EMPTY_RECAP, ...(result[STORAGE_KEYS.recap] as Partial<StoredRecap> | undefined) };
};

export const updateStoredRecap = (update: (current: StoredRecap) => StoredRecap): Promise<void> =>
  queueRecap(async () => {
    await chrome.storage.local.set({ [STORAGE_KEYS.recap]: update(await getStoredRecap()) });
  });

export const clearStoredRecap = (): Promise<void> => queueRecap(() => chrome.storage.local.remove(STORAGE_KEYS.recap));