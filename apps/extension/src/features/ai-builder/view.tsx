import { useState } from "react";
import { BackHeader, ScreenBody, ScreenTitle } from "@/components/shared/screen";
import { useI18n } from "@/hooks/i18n-provider";
import { aiPanel } from "@/hooks/ai-panel";
import { HistorySection } from "@/features/ai-builder/history-section";
import { ServerCard } from "@/features/ai-builder/server-card";
import { GROUP_ICONS } from "@/features/ai-builder/tool-meta";
import { ToolGroupSheet } from "@/features/ai-builder/tool-group-sheet";
import { AI_TOOL_GROUPS, AI_TOOLS, type AiToolGroup } from "@/features/ai-builder/tools";
import { Section } from "@/ui/section";

export const AiBuilderView = () => {
  const { t } = useI18n();
  const [group, setGroup] = useState<AiToolGroup | null>(null);

  return (
    <>
      <BackHeader onBack={aiPanel.close} />
      <ScreenBody className="gap-6">
        <ScreenTitle title={t("ai.hero.title")} subtitle={t("ai.hero.description")} />

        <ServerCard />

        <Section title={t("ai.tools.title")} action={<span className="text-label-sm text-muted">{t("ai.tools.count", { count: AI_TOOLS.length })}</span>}>
          <div className="grid grid-cols-3 gap-2">
            {AI_TOOL_GROUPS.map((entry) => (
              <button
                key={entry}
                type="button"
                onClick={() => setGroup(entry)}
                className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-3 text-left transition-colors hover:border-line-strong hover:bg-hover"
              >
                <span className="flex size-8 items-center justify-center rounded-md bg-hover text-muted">{GROUP_ICONS[entry]}</span>
                <div className="flex flex-col">
                  <span className="text-label-lg font-medium text-ink">{t(`ai.group.${entry}`)}</span>
                  <span className="text-label-md text-muted">{t("ai.tools.count", { count: AI_TOOLS.filter((tool) => tool.group === entry).length })}</span>
                </div>
              </button>
            ))}
          </div>
        </Section>

        <HistorySection />
      </ScreenBody>
      {group && <ToolGroupSheet key={group} group={group} onClose={() => setGroup(null)} />}
    </>
  );
};