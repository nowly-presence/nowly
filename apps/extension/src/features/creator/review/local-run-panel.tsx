import { CONTENT_REFUSAL_KEYS } from "@/shared/content-refusal";
import { useState } from "react";
import { RiPlayLine, RiStopLine } from "@remixicon/react";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { usePresenceActions } from "@/hooks/use-presence-actions";
import { sendMessage } from "@/lib/messages";
import { creatorSlug } from "@/shared/creator/creator-presence";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Card } from "@/ui/card";
import { Section } from "@/ui/section";

const LOCAL_ERRORS: Record<string, MessageKey> = {
  USER_SCRIPTS_UNAVAILABLE: "creator.local.errorUserScripts",
  ...CONTENT_REFUSAL_KEYS
};

export const LocalRunPanel = ({ draft, blocked }: {
  draft: CreatorDraft;
  blocked: boolean;
}) => {
  const { t } = useI18n();
  const { state, refresh } = useExtensionState();
  const actions = usePresenceActions();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string>();
  const slug = creatorSlug(draft.id);
  const running = state.presences[slug];
  const imagesPending = Boolean(running?.creator && ((draft.assets.logo && !running.creator.logoUrl) || (draft.assets.icon && !running.creator.iconUrl)));

  const start = async () => {
    setStarting(true);
    setError(undefined);
    const result = await sendMessage("CREATOR_ACTIVATE_LOCAL", { draftId: draft.id });
    await refresh.presences();
    setStarting(false);

    if (!result.ok) setError(t(LOCAL_ERRORS[result.error ?? ""] ?? "creator.local.error"));
  };

  return (
    <Section title={t("creator.local.title")}>
      <Card className="flex flex-col gap-3 p-4">
        {running && <span className="text-label-lg font-medium text-success">{t("creator.local.running")}</span>}
        <p className="text-label-md text-muted">{t("creator.local.hint")}</p>
        {blocked && <p className="text-label-md text-muted">{t(running ? "creator.local.outdated" : "creator.local.blocked")}</p>}
        {imagesPending && <p className="text-label-md text-muted">{t("creator.local.imagesPending")}</p>}
        {error && <p className="text-label-md text-danger">{error}</p>}
        {running ? (
          <Button
            variant="secondary"
            icon={<RiStopLine className="size-4" />}
            loading={actions.isPending(slug)}
            onClick={() => void actions.uninstall(slug, running.metadata.name)}
          >
            {t("creator.local.stop")}
          </Button>
        ) : (
          <Button icon={<RiPlayLine className="size-4" />} loading={starting} disabled={blocked} onClick={() => void start()}>
            {t("creator.local.start")}
          </Button>
        )}
      </Card>
    </Section>
  );
};