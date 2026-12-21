import { useEffect, useState } from "react";
import { RecapMissed } from "@/features/recap/missed";
import { RecapStory } from "@/features/recap/story";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { sendMessage } from "@/lib/messages";
import type { RecapState } from "@/shared/recap";

export const RecapView = ({ onClose }: {
  onClose: () => void;
}) => {
  const { refresh } = useExtensionState();
  const [recap, setRecap] = useState<RecapState | null>(null);

  useEffect(() => {
    void sendMessage("GET_RECAP").then(setRecap);
    void sendMessage("MARK_RECAP_SEEN");
  }, []);

  const enable = async () => {
    await sendMessage("SET_ANALYTICS_CONSENT", { granted: true });
    await refresh.consent();
    onClose();
  };

  if (!recap || recap.year === null) return <div className="h-full bg-(--recap-bg)" />;
  if (recap.summary) return <RecapStory summary={recap.summary} onClose={onClose} />;

  return <RecapMissed year={recap.year} enabled={recap.enabled} onEnable={() => void enable()} onClose={onClose} />;
};