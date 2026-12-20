import { useEffect, useState } from "react";
import { AI_SESSION_KEY, normalizeAiSession } from "@/shared/builder/session";
import type { CreatorStep } from "@nowly/presence-creator/creator-types";

export type AiFocusCall = {
  id: string;
  step: CreatorStep;
  page: string;
};

export const useFollow = (presenceId: string): AiFocusCall | null => {
  const [focus, setFocus] = useState<AiFocusCall | null>(null);

  useEffect(() => {
    const read = (value: unknown) => {
      const session = normalizeAiSession(value);
      const call = session.following ? session.calls.find((entry) => entry.status === "ok" && entry.step && entry.presenceId === presenceId) : undefined;

      setFocus(call?.step ? { id: call.id, step: call.step, page: call.page ?? "" } : null);
    };
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "session" && changes[AI_SESSION_KEY]) read(changes[AI_SESSION_KEY].newValue);
    };

    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, [presenceId]);

  return focus;
};