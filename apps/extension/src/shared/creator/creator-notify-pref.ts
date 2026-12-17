export const CREATOR_NOTIFY_KEY = "creatorSubmissionNotifyEnabled";

export const loadCreatorNotifyPref = async (): Promise<boolean | undefined> => {
  const stored = await chrome.storage.local.get(CREATOR_NOTIFY_KEY);

  const value = stored[CREATOR_NOTIFY_KEY];
  return typeof value === "boolean" ? value : undefined;
};

export const saveCreatorNotifyPref = (enabled: boolean): Promise<void> => chrome.storage.local.set({ [CREATOR_NOTIFY_KEY]: enabled });