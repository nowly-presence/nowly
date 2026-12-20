import { useMemo } from "react";
import { RiEyeLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { useCreatorDrafts } from "@/hooks/use-creator-drafts";
import { aiSession, useAiSession } from "@/features/ai-builder/session";
import { CallFeed } from "@/features/ai-builder/developer-feed";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Frame } from "@/ui/frame";
import { LiveDot } from "@/ui/live-dot";

const USAGE_ROWS = 6;
const USAGE_SKELETON = ["w-full", "w-2/3", "w-1/3"] as const;

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col gap-1 rounded-lg border border-line bg-surface px-4 py-3">
    <span className="text-label-md text-muted">{label}</span>
    <span className="font-mono text-headline-sm font-medium tracking-[-0.4px] text-ink tabular-nums">{value}</span>
  </div>
);

export const DeveloperDashboard = () => {
  const { t } = useI18n();
  const { calls, client, following, scopes } = useAiSession();
  const { drafts } = useCreatorDrafts();
  const workingId = calls.find((call) => call.presenceId)?.presenceId;
  const working = workingId ? drafts[workingId] : undefined;

  const stats = useMemo(() => {
    const finished = calls.filter((call) => call.status !== "running");

    const total = finished.reduce((sum, call) => sum + call.ms, 0);
    const usage = new Map<string, number>();
    calls.forEach((call) => usage.set(call.tool, (usage.get(call.tool) ?? 0) + 1));

    return {
      errors: calls.filter((call) => call.status === "error").length,
      tools: usage.size,
      average: finished.length > 0 ? Math.round(total / finished.length) : 0,
      top: [...usage.entries()].sort((a, b) => b[1] - a[1]).slice(0, USAGE_ROWS)
    };
  }, [calls]);

  const peak = stats.top[0]?.[1] ?? 1;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-8">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="flex items-center gap-2.5 text-headline-md font-medium tracking-[-0.4px] text-ink">
            {client}
            <Badge tone="success" icon={<LiveDot />}>
              {t("ai.live.status")}
            </Badge>
          </h1>
          <p className="text-body-sm text-muted">{t("ai.live.text")}</p>
        </div>
        <Button variant={following ? "secondary" : "primary"} icon={<RiEyeLine className="size-4" />} onClick={() => aiSession.follow(!following)}>
          {following ? t("ai.live.following") : t("ai.live.follow")}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={t("ai.stat.calls")} value={String(calls.length)} />
        <Stat label={t("ai.stat.errors")} value={String(stats.errors)} />
        <Stat label={t("ai.stat.tools")} value={String(stats.tools)} />
        <Stat label={t("ai.stat.average")} value={calls.length > 0 ? `${stats.average} ms` : "-"} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
        <Frame title={t("ai.feed.title")} padded={false}>
          <CallFeed calls={calls} />
        </Frame>

        <aside className="flex flex-col gap-6">
          {working && (
            <Frame title={t("ai.work.title")}>
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-md bg-primary-soft font-mono text-label-lg font-medium text-primary">
                  {(working.name.trim() || t("creator.untitled")).slice(0, 2).toUpperCase()}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-label-lg font-medium text-ink">{working.name.trim() || t("creator.untitled")}</span>
                  <span className="text-label-md text-muted">
                    {t("ai.work.meta", {
                      pages: working.pages.length,
                      variables: working.pages.reduce((sum, page) => sum + page.variables.length, 0)
                    })}
                  </span>
                </div>
              </div>
            </Frame>
          )}

          <Frame title={t("ai.usage.title")} description={scopes.page ? t("ai.usage.pageOn") : t("ai.usage.pageOff")}>
            {stats.top.length === 0 && (
              <div className="relative">
                <ul aria-hidden className="flex flex-col gap-3 opacity-60 blur-[1px] select-none">
                  {USAGE_SKELETON.map((width) => (
                    <li key={width} className="flex flex-col gap-1.5">
                      <span className="h-3 w-24 rounded bg-hover" />
                      <span className="h-1 rounded-full bg-hover">
                        <span className={`block h-full rounded-full bg-line ${width}`} />
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="absolute inset-0 flex items-center justify-center">
                  <span className="rounded-md bg-surface/80 px-3 py-1.5 text-body-sm text-muted">{t("ai.feed.empty")}</span>
                </p>
              </div>
            )}
            {stats.top.length > 0 && (
              <ul className="flex flex-col gap-3">
                {stats.top.map(([tool, count]) => (
                  <li key={tool} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-label-sm text-ink">{tool}</span>
                      <span className="font-mono text-label-sm text-muted tabular-nums">{count}</span>
                    </div>
                    <span className="h-1 overflow-hidden rounded-full bg-hover">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${(count / peak) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Frame>
          <Frame
            title={t("ai.page.stop")}
            action={
              <Button size="sm" variant="danger" onClick={aiSession.stop}>
                {t("ai.bar.stop")}
              </Button>
            }
          />
        </aside>
      </div>
    </div>
  );
};