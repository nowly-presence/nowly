import { useEffect } from "react";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { useRecap } from "@/hooks/use-recap";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";

export const RecapPrompt = () => {
  const { state, updateSettings } = useExtensionState();
  const { t } = useI18n();
  const { stack, push } = useNav();
  const recap = useRecap();
  const due = recap !== null && recap.year !== null && !recap.seen && (recap.summary !== null || !recap.enabled);
  const idle = stack.length === 0;
  const notice = state.ready && state.analyticsConsent && state.settings.recapEnabled === undefined;
  const choose = (recapEnabled: boolean) => void updateSettings({ recapEnabled });

  useEffect(() => {
    if (due && idle && !notice) push({ name: "recap" });
  }, [due, notice]);

  return (
    <Sheet
      open={notice}
      onClose={() => choose(true)}
      title={t("recap.noticeTitle")}
      description={t("recap.noticeText")}
      closeLabel={t("action.close")}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={() => choose(false)}>
            {t("recap.noticeDisable")}
          </Button>
          <Button className="flex-1 justify-center" onClick={() => choose(true)}>
            {t("recap.noticeKeep")}
          </Button>
        </>
      }
    />
  );
};