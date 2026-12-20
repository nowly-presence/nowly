import { addRuntimeLog } from "@/background/runtime-logs";
import { signOutLocally } from "@/background/services/account-sync";
import { STORAGE_KEYS } from "@/background/storage/keys";
import { IS_CANARY } from "@/shared/brand";

const RELOAD_DELAY_MS = 300;

const KEPT_KEYS: string[] = [STORAGE_KEYS.onboarding, STORAGE_KEYS.deviceId, STORAGE_KEYS.deviceToken, STORAGE_KEYS.analyticsConsent, STORAGE_KEYS.legal];

export const resetLocalData = async (): Promise<boolean> => {
  if (!IS_CANARY) return false;

  await signOutLocally();
  const stored = await chrome.storage.local.get(null);
  const removable = Object.keys(stored).filter((key) => !KEPT_KEYS.includes(key));
  await chrome.storage.local.remove(removable);
  await chrome.storage.session.clear();
  addRuntimeLog("info", "settings", "local data reset", { keys: removable.length });
  setTimeout(() => chrome.runtime.reload(), RELOAD_DELAY_MS);
  return true;
};