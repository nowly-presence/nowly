import { EXTENSION_BLOCK_KEY, normalizeExtensionBlock, type ExtensionBlockState } from "@/shared/extension-blocks";

export const getExtensionBlock = async (): Promise<ExtensionBlockState> => {
  const data = await chrome.storage.local.get(EXTENSION_BLOCK_KEY);
  return normalizeExtensionBlock(data[EXTENSION_BLOCK_KEY]);
};

export const setExtensionBlock = async (state: ExtensionBlockState): Promise<void> => {
  await chrome.storage.local.set({ [EXTENSION_BLOCK_KEY]: state });
};