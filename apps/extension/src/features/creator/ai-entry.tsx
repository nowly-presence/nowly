import { RiSparklingLine } from "@remixicon/react";
import { BetaTitle } from "@/components/shared/beta-title";
import { FeatureReveal } from "@/components/shared/feature-reveal";
import { useI18n } from "@/hooks/i18n-provider";
import { aiPanel } from "@/hooks/ai-panel";
import { useNav } from "@/hooks/navigation-provider";
import { AI_ASSISTANT_REVEAL, HIDE_INSTALLED_REVEAL } from "@/shared/feature-reveal";
import { IconTile } from "@/ui/icon-tile";
import { Row } from "@/ui/row";

export const AiEntryRow = () => {
  const { t } = useI18n();
  const { setTab } = useNav();

  return (
    <div>
      <FeatureReveal
        {...AI_ASSISTANT_REVEAL}
        chained
        nextId={HIDE_INSTALLED_REVEAL.id}
        onNext={() => setTab("settings")}
        text={t("reveal.aiAssistant")}
        hint={t("reveal.aiAssistantHint")}
      >
        <Row
          leading={<IconTile icon={<RiSparklingLine className="size-[18px] text-muted" />} />}
          title={<BetaTitle>{t("ai.entry.title")}</BetaTitle>}
          description={t("ai.entry.hint")}
          onClick={aiPanel.open}
          chevron
        />
      </FeatureReveal>
    </div>
  );
};