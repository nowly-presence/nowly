import { useCallback, useEffect, useRef, useState } from "react";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { CREATOR_DRAFTS_KEY, loadDrafts } from "@/shared/creator/creator-storage";
import { touch } from "@nowly/presence-creator/creator-draft";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";

const AUTOSAVE_DELAY_MS = 500;

export type DraftUpdate = (update: Partial<CreatorDraft> | ((draft: CreatorDraft) => CreatorDraft)) => void;

export const useDraftEditor = (initial: CreatorDraft, persist: (draft: CreatorDraft) => Promise<void>) => {
  const [draft, setDraft] = useState(initial);
  const latest = useRef(initial);
  const dirty = useRef(false);
  const persistLater = useDebouncedCallback((next: CreatorDraft) => {
    dirty.current = false;
    void persist(next);
  }, AUTOSAVE_DELAY_MS);

  useEffect(() => () => {
    if (dirty.current) void persist(latest.current);
  }, [persist]);

  useEffect(() => {
    const reload = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== "local" || !changes[CREATOR_DRAFTS_KEY]) return;

      void loadDrafts().then((drafts) => {
        const stored = drafts[initial.id];

        if (!stored || dirty.current || stored.updatedAt <= latest.current.updatedAt) return;

        latest.current = stored;
        setDraft(stored);
      });
    };

    chrome.storage.onChanged.addListener(reload);
    return () => chrome.storage.onChanged.removeListener(reload);
  }, [initial.id]);

  const update = useCallback<DraftUpdate>((change) => {
    setDraft((current) => {
      const changed = typeof change === "function" ? change(current) : { ...current, ...change };

      if (changed === current) return current;

      const next = touch(changed);
      latest.current = next;
      dirty.current = true;
      persistLater(next);
      return next;
    });
  }, [persistLater]);

  return { draft, update };
};