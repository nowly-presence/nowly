import { useCallback, useEffect, useState } from "react";
import { CREATOR_NOTIFY_KEY, loadCreatorNotifyPref, saveCreatorNotifyPref } from "@/shared/creator/creator-notify-pref";

export const useCreatorNotifyPref = () => {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const read = async () => {
      const pref = await loadCreatorNotifyPref();

      const granted =
        pref === true &&
        (await chrome.permissions
          .contains({
            permissions: ["notifications"]
          })
          .catch(() => false));
      setEnabled(granted);
    };
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && CREATOR_NOTIFY_KEY in changes) void read();
    };
    void read();
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  const change = useCallback(async (next: boolean): Promise<boolean> => {
    const granted = next
      ? await chrome.permissions
          .request({
            permissions: ["notifications"]
          })
          .catch(() => false)
      : false;
    await saveCreatorNotifyPref(granted);
    setEnabled(granted);
    return !next || granted;
  }, []);

  return { enabled, change };
};