import { useState } from "react";
import { BackHeader, ScreenBody } from "@/components/shared/screen";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { useAiSession } from "@/features/ai-builder/session";
import { ServerCard } from "@/features/ai-builder/server-card";
import { GROUP_ICONS } from "@/features/ai-builder/tool-meta";
import { ToolGroupSheet } from "@/features/ai-builder/tool-group-sheet";
import { AI_TOOL_GROUPS, AI_TOOLS, type AiToolGroup } from "@/features/ai-builder/tools";
import { Frame } from "@/ui/frame";
import { Section } from "@/ui/section";

const STEPS = ["start", "connect", "follow"] as const;

export const AiBuilderView = () => {
  const { t } = useI18n();
  const { pop } = useNav();
  const [group, setGroup] = useState<AiToolGroup | null>(null);
  const { host } = useAiSession();
  const running = host === "waiting" || host === "authorize" || host === "live";

  return (
    <>
      <BackHeader title={t("ai.title")} onBack={pop} backLabel={t("action.back")} />
      <ScreenBody className="gap-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-headline-sm font-medium tracking-[-0.3px] text-balance text-ink">{t("ai.hero.title")}</h1>
          <p className="text-body-sm text-muted">{t("ai.hero.description")}</p>
        </div>

        <ServerCard />

        {!running && (
          <Frame title={t("ai.steps.title")} footer={<p className="text-label-sm text-muted">{t("ai.guard.text")}</p>}>
            <ol className="flex flex-col gap-3">
              {STEPS.map((step, index) => (
                <li key={step} className="flex items-center gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft font-mono text-label-sm font-medium text-primary">
                    {index + 1}
                  </span>
                  <span className="text-label-lg font-medium text-ink">{t(`ai.steps.${step}`)}</span>
                </li>
              ))}
            </ol>
          </Frame>
        )}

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
      </ScreenBody>
      {group && <ToolGroupSheet key={group} group={group} onClose={() => setGroup(null)} />}
    </>
  );
};