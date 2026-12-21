import { RiHistoryLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { useAiHistory } from "@/hooks/use-ai-history";
import { useCreatorDrafts } from "@/hooks/use-creator-drafts";
import { openUrlOnce } from "@/shared/browser-links";
import { Row } from "@/ui/row";
import { Section } from "@/ui/section";

export const historyPageUrl = (presenceId: string) => chrome.runtime.getURL(`sidepanel/index.html?developer=1&presence=${encodeURIComponent(presenceId)}`);

export const HistorySection = () => {
  const { t, locale } = useI18n();
  const history = useAiHistory();
  const { drafts } = useCreatorDrafts();
  const entries = Object.entries(history)
    .filter(([, log]) => log.calls.length > 0)
    .sort((a, b) => (b[1].calls.at(-1)?.at ?? 0) - (a[1].calls.at(-1)?.at ?? 0));

  if (entries.length === 0) return null;

  return (
    <Section title={t("ai.history.title")}>
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <ul className="divide-y divide-line">
          {entries.map(([id, log]) => (
            <li key={id}>
              <Row
                leading={
                  <span className="flex size-8 items-center justify-center rounded-md bg-hover text-muted [&>svg]:size-4">
                    <RiHistoryLine />
                  </span>
                }
                title={drafts[id]?.name.trim() || t("creator.untitled")}
                description={t("ai.history.meta", {
                  count: log.calls.length,
                  date: new Date(log.calls.at(-1)?.at ?? 0).toLocaleDateString(locale)
                })}
                chevron
                onClick={() => void openUrlOnce(historyPageUrl(id))}
              />
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
};