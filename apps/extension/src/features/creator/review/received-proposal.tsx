import { useState } from "react";
import { RiDownload2Line } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { normalizeDraft } from "@nowly/presence-creator/creator-draft";
import type { CreatorDefinition } from "@nowly/presence-creator/creator-schema";
import { Button } from "@/ui/button";
import { Frame } from "@/ui/frame";
import { Sheet } from "@/ui/sheet";
import { useToast } from "@/ui/toast";
import type { DraftUpdate } from "@/features/creator/use-draft-editor";

export const ReceivedProposal = ({ definition, update }: {
  definition: CreatorDefinition;
  update: DraftUpdate;
}) => {
  const { t } = useI18n();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState(false);

  const apply = () => {
    update((current) =>
      normalizeDraft({
        ...current,
        ...definition,
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: Date.now(),
        step: current.step,
        name: current.name,
        author: current.author
      })
    );
    setConfirming(false);
    toast(t("creator.proposal.applied"));
  };

  return (
    <>
      <Frame
        title={t("creator.proposal.receivedTitle")}
        description={t("creator.proposal.receivedDescription")}
        footer={
          <Button size="sm" className="ml-auto" icon={<RiDownload2Line className="size-3.5" />} onClick={() => setConfirming(true)}>
            {t("creator.proposal.apply")}
          </Button>
        }
      />
      <Sheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title={t("creator.proposal.apply")}
        description={t("creator.proposal.confirm")}
        closeLabel={t("action.close")}
        footer={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setConfirming(false)}>
              {t("action.cancel")}
            </Button>
            <Button className="flex-1" onClick={apply}>
              {t("creator.proposal.apply")}
            </Button>
          </>
        }
      />
    </>
  );
};