import { useMemo, useState } from "react";
import { useI18n } from "@/hooks/i18n-provider";
import { useAiHistory } from "@/hooks/use-ai-history";
import { useCreatorDrafts } from "@/hooks/use-creator-drafts";
import { CallDetail } from "@/features/ai-builder/developer-detail";
import { CallTable } from "@/features/ai-builder/developer-feed";
import type { AiCall } from "@/features/ai-builder/session";
import { Frame } from "@/ui/frame";

export const DeveloperHistory = ({ presenceId }: {
  presenceId: string;
}) => {
  const { t } = useI18n();
  const history = useAiHistory();
  const { drafts } = useCreatorDrafts();
  const [selectedId, setSelectedId] = useState<string>();
  const name = drafts[presenceId]?.name.trim() || t("creator.untitled");

  const calls = useMemo<AiCall[]>(() =>
    (history[presenceId]?.calls ?? [])
      .map((call, index) => ({
        ...call,
        id: String(index)
      }))
      .reverse(), [history, presenceId]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-headline-md font-medium tracking-[-0.4px] text-ink">{t("ai.history.pageTitle", { name })}</h1>
        <p className="text-body-sm text-muted">{t("ai.history.pageText")}</p>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Frame title={t("ai.history.title")} padded={false}>
          <CallTable calls={calls} selectedId={selectedId} onSelect={setSelectedId} />
        </Frame>
        <CallDetail call={calls.find((call) => call.id === selectedId)} />
      </div>
    </div>
  );
};