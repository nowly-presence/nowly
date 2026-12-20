import { useEffect } from "react";
import { useNav } from "@/hooks/navigation-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { aiSession, useAiSession } from "@/features/ai-builder/session";
import { Button } from "@/ui/button";

const TARGET_CLASS = "ai-target";
const TARGET_MS = 1800;
const TARGET_TRIES = 20;
const TARGET_RETRY_MS = 100;

export const FollowOverlay = () => {
  const { t } = useI18n();
  const { calls } = useAiSession();
  const latest = calls[0];

  const { route, push } = useNav();

  useEffect(() => {
    if (!latest?.presenceId || !latest.step) return;

    if (route?.name === "creator" && route.draftId === latest.presenceId) return;

    push({
      name: "creator",
      draftId: latest.presenceId,
      step: latest.step
    });
  }, [latest?.id]);

  useEffect(() => {
    if (!latest || latest.status !== "ok") return;

    let target: Element | null | undefined;
    let tries = 0;
    let hide: ReturnType<typeof setTimeout> | undefined;
    const find = setInterval(() => {
      target = document.querySelector(`[data-tool="${CSS.escape(latest.tool)}"]`)?.firstElementChild;
      tries += 1;

      if (!target && tries < TARGET_TRIES) return;

      clearInterval(find);

      if (!target) return;

      const element = target;
      element.classList.add(TARGET_CLASS);
      element.scrollIntoView({
        block: "center",
        behavior: "smooth"
      });
      hide = setTimeout(() => element.classList.remove(TARGET_CLASS), TARGET_MS);
    }, TARGET_RETRY_MS);

    return () => {
      clearInterval(find);
      clearTimeout(hide);
      target?.classList.remove(TARGET_CLASS);
    };
  }, [latest?.id, latest?.status]);

  return (
    <>
      <div className="ai-fx" aria-hidden />
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-2 pb-7">
        <div className="pointer-events-auto flex w-full max-w-[372px] items-center gap-3 rounded-xl border border-tertiary-edge bg-tertiary/80 p-1 pl-4 backdrop-blur-xl">
          <div key={latest?.id} className="ai-line-in flex min-w-0 flex-1 flex-col">
            <span className="text-label-sm text-on-tertiary-muted">{t("ai.follow.label")}</span>
            <span className="truncate font-mono text-label-md text-on-tertiary">{latest ? latest.tool : t("ai.follow.idle")}</span>
          </div>
          <span className="shrink-0 font-mono text-label-sm text-on-tertiary-muted tabular-nums">{t("ai.follow.calls", { count: calls.length })}</span>
          <Button
            variant="ghost"
            className="h-10 rounded-md bg-tertiary-line px-3.5 text-on-tertiary hover:bg-on-tertiary/10"
            onClick={() => aiSession.follow(false)}
          >
            {t("ai.follow.leave")}
          </Button>
        </div>
      </div>
    </>
  );
};