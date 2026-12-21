import { Wordmark } from "@/components/shared/wordmark";
import { useI18n } from "@/hooks/i18n-provider";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useResolvedTheme } from "@/hooks/use-theme";
import { useAiSession } from "@/features/ai-builder/session";
import { DeveloperAuthorize } from "@/features/ai-builder/developer-authorize";
import { DeveloperHistory } from "@/features/ai-builder/developer-history";
import { DeveloperDashboard } from "@/features/ai-builder/developer-dashboard";
import { DeveloperWaiting } from "@/features/ai-builder/developer-waiting";

export const DeveloperPage = () => {
  const { t } = useI18n();
  const theme = useResolvedTheme(useExtensionState().state.settings.appearance);
  const { host } = useAiSession();
  const presenceId = new URLSearchParams(window.location.search).get("presence");

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="flex h-14 items-center gap-3 border-b border-line bg-surface px-4">
        <Wordmark theme={theme} className="h-8" />
      </header>
      <main className="flex-1">
        {presenceId && <DeveloperHistory presenceId={presenceId} />}
        {!presenceId && host === "waiting" && <DeveloperWaiting />}
        {!presenceId && host === "authorize" && <DeveloperAuthorize />}
        {!presenceId && host === "live" && <DeveloperDashboard />}
        {!presenceId && (host === "ready" || host === "unsupported") && (
          <p className="mx-auto max-w-md px-5 py-24 text-center text-body-sm text-muted">{t("ai.page.idle")}</p>
        )}
      </main>
    </div>
  );
};