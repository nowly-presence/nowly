import { useI18n } from "@/hooks/i18n-provider";
import { aiSession, useAiSession } from "@/features/ai-builder/session";
import { Button } from "@/ui/button";

export const FollowBar = () => {
  const { t } = useI18n();
  const { calls } = useAiSession();
  const latest = calls[0];

  return (
    <div role="status" className="mx-2 mb-2 flex items-center gap-3 rounded-xl border border-tertiary-edge bg-tertiary p-1 pl-4">
      <div key={latest?.id} className="ai-line-in flex min-w-0 flex-1 flex-col">
        <span className="text-label-sm text-on-tertiary-muted">{t("ai.follow.label")}</span>
        <span className="truncate font-mono text-label-md text-on-tertiary">{latest ? latest.tool : t("ai.follow.idle")}</span>
      </div>
      <span className="shrink-0 font-mono text-label-sm text-on-tertiary-muted tabular-nums">{t("ai.follow.calls", { count: calls.length })}</span>
      <Button
        variant="ghost"
        className="h-10 rounded-md bg-tertiary-line px-3.5 text-on-tertiary hover:bg-on-tertiary/10"
        onClick={(event) => {
          event.stopPropagation();
          aiSession.follow(false);
        }}
      >
        {t("ai.follow.leave")}
      </Button>
    </div>
  );
};