import { useEffect, useRef } from "react";
import { FollowBar } from "@/features/ai-builder/follow-bar";
import { useAiSession } from "@/features/ai-builder/session";
import { AiBuilderView } from "@/features/ai-builder/view";
import { SheetLayer } from "@/features/layout/sheet-layer";
import { aiPanel, useAiPanel } from "@/hooks/ai-panel";
import { useI18n } from "@/hooks/i18n-provider";

export const AiSheet = () => {
  const { t } = useI18n();
  const opened = useAiPanel();
  const { following } = useAiSession();
  const wasFollowing = useRef(following);

  useEffect(() => {
    if (following && !wasFollowing.current) aiPanel.close();

    wasFollowing.current = following;
  }, [following]);

  if (!opened && !following) return null;

  return (
    <SheetLayer
      active
      closeLabel={t("action.close")}
      onClose={aiPanel.close}
      peek={!opened}
      onExpand={aiPanel.open}
      header={following ? <FollowBar /> : undefined}
    >
      <AiBuilderView />
    </SheetLayer>
  );
};