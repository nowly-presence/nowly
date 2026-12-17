import { useEffect, useState } from "react";
import { useCreatorDrafts } from "@/hooks/use-creator-drafts";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { CREATOR_STORE_SEEN_KEY, loadStoreSeen, runsLocally } from "@/shared/creator/creator-lifecycle";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";

export const useHomeCreatorDrafts = (): CreatorDraft[] => {
  const { state } = useExtensionState();
  const { list } = useCreatorDrafts();
  const [storeSeen, setStoreSeen] = useState<string[]>([]);

  useEffect(() => {
    void loadStoreSeen().then(setStoreSeen);
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && CREATOR_STORE_SEEN_KEY in changes) void loadStoreSeen().then(setStoreSeen);
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  return list.filter((draft) => runsLocally(draft, state.presences, storeSeen));
};