import { useState } from "react";
import { RiPlayLine, RiStopLine } from "@remixicon/react";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { usePresenceActions } from "@/hooks/use-presence-actions";
import { sendMessage } from "@/lib/messages";
import type { SubmissionDetail } from "@/shared/admin/admin-types";
import { Button } from "@/ui/button";
import { Card } from "@/ui/card";
import { Section } from "@/ui/section";

export const AdminTestPanel = ({ detail }: {
  detail: SubmissionDetail;
}) => {
  const { t } = useI18n();
  const { state, refresh } = useExtensionState();
  const actions = usePresenceActions();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string>();
  const running = Object.entries(state.presences).find(([, presence]) => presence.creator?.submissionId === detail.id);
  const current = running?.[1].creator?.updatedAt === detail.revision;

  if (!detail.definition) return null;

  const start = async () => {
    setStarting(true);
    setError(undefined);
    const result = await sendMessage("ADMIN_TEST_SUBMISSION", { id: detail.id });
    await refresh.presences();
    setStarting(false);

    if (!result.ok) setError(t(result.error === "USER_SCRIPTS_UNAVAILABLE" ? "creator.local.errorUserScripts" : "creator.local.error"));
  };

  return (
    <Section title={t("admin.test.title")}>
      <Card className="flex flex-col gap-3 p-4">
        {running && <span className="text-label-lg font-medium text-success">{t("creator.local.running")}</span>}
        <p className="text-label-md text-muted">{t("admin.test.hint", { sites: detail.definition.domains.join(", ") })}</p>
        {error && <p className="text-label-md text-danger">{error}</p>}
        {!current && (
          <Button variant="secondary" icon={<RiPlayLine className="size-4" />} loading={starting} onClick={() => void start()}>
            {t(running ? "admin.test.update" : "admin.test.start")}
          </Button>
        )}
        {running && (
          <Button
            variant="secondary"
            icon={<RiStopLine className="size-4" />}
            loading={actions.isPending(running[0])}
            onClick={() => void actions.uninstall(running[0], running[1].metadata.name)}
          >
            {t("creator.local.stop")}
          </Button>
        )}
      </Card>
    </Section>
  );
};