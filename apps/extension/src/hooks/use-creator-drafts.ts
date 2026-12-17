import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CREATOR_DRAFTS_KEY, deleteDraft, loadDrafts, saveDraft, sortedDrafts, type CreatorDrafts } from "@/shared/creator/creator-storage";
import { sendMessage } from "@/lib/messages";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";

export const useCreatorDrafts = () => {
  const [drafts, setDrafts] = useState<CreatorDrafts>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void loadDrafts().then((value) => {
      setDrafts(value);
      setReady(true);
    });
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && CREATOR_DRAFTS_KEY in changes) void loadDrafts().then(setDrafts);
    };
    chrome.storage.onChanged.addListener(onChanged);
    void sendMessage("CREATOR_SYNC_DRAFTS").catch(() => undefined);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  const save = useCallback(async (draft: CreatorDraft) => {
    setDrafts((current) => ({
      ...current,
      [draft.id]: draft
    }));
    await saveDraft(draft);
  }, []);

  const remove = useCallback(async (id: string) => {
    setDrafts(({ [id]: _removed, ...rest }) => rest);
    await deleteDraft(id);
  }, []);

  const list = useMemo(() => sortedDrafts(drafts), [drafts]);
  const latestList = useRef(list);
  latestList.current = list;
  const submissionIds = list.flatMap((draft) => (draft.submission ? [draft.submission.id] : [])).join(",");

  useEffect(() => {
    if (!ready || !submissionIds) return;

    const refresh = async () => {
      const latest = await sendMessage("CREATOR_FETCH_SUBMISSIONS", { ids: submissionIds.split(",") });

      for (const submission of latest) {
        const draft = latestList.current.find((entry) => entry.submission?.id === submission.id);

        if (draft?.submission && JSON.stringify(draft.submission) !== JSON.stringify(submission)) await save({ ...draft, submission });
      }
    };

    void refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [ready, submissionIds, save]);

  return { drafts, list, ready, save, remove };
};