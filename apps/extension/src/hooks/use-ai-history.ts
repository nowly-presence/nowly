import { useEffect, useState } from "react";
import { AI_HISTORY_KEY, parseAiHistory, type AiHistory } from "@/shared/builder/history";

export const useAiHistory = (): AiHistory => {
  const [history, setHistory] = useState<AiHistory>({});

  useEffect(() => {
    const load = () => void chrome.storage.local.get(AI_HISTORY_KEY).then((stored) => setHistory(parseAiHistory(stored[AI_HISTORY_KEY])));
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && AI_HISTORY_KEY in changes) load();
    };

    load();
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  return history;
};