import { useEffect, useState } from "react";
import { sendMessage } from "@/lib/messages";

export const useCreatorPresenceProbe = (slug: string, enabled: boolean): boolean => {
  const [published, setPublished] = useState(false);

  useEffect(() => {
    setPublished(false);

    if (!enabled) return;

    let cancelled = false;
    void sendMessage("CREATOR_PROBE_PUBLISHED", { slug }).then((revision) => {
      if (!cancelled) setPublished(revision !== null);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, enabled]);

  return published;
};