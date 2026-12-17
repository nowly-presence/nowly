import { useState } from "react";
import { RiSendPlaneLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { creatorDefinition } from "@nowly/presence-creator/creator-export";
import { REVIEW_MESSAGE_MAX_LENGTH } from "@nowly/presence-creator/creator-submission-policy";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Frame } from "@/ui/frame";
import { Textarea } from "@/ui/textarea";

export const ProposalPanel = ({ draft, review }: {
  draft: CreatorDraft;
  review: NonNullable<CreatorDraft["review"]>;
}) => {
  const { t } = useI18n();
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const send = async () => {
    setStatus("sending");
    const result = await sendMessage("CREATOR_SEND_PROPOSAL", {
      ...review,
      message: message.trim(),
      definition: creatorDefinition(draft)
    });
    setStatus(result.ok ? "sent" : "error");
  };

  if (status === "sent") return <Frame empty title={t("creator.proposal.sent")} description={t("creator.proposal.description")} />;

  return (
    <Frame title={t("creator.proposal.title")} description={t("creator.proposal.description")}>
      <Textarea
        value={message}
        maxLength={REVIEW_MESSAGE_MAX_LENGTH}
        aria-label={t("creator.proposal.message")}
        placeholder={t("creator.proposal.message")}
        onChange={(event) => setMessage(event.target.value)}
      />
      {status === "error" && <p className="text-label-md text-danger">{t("creator.proposal.error")}</p>}
      <Button icon={<RiSendPlaneLine className="size-4" />} loading={status === "sending"} disabled={!message.trim()} onClick={() => void send()}>
        {t("creator.proposal.send")}
      </Button>
    </Frame>
  );
};