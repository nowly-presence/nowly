import { RiExternalLinkLine, RiShieldCrossLine } from "@remixicon/react";
import { Button } from "@/ui/button";
import { useI18n } from "@/hooks/i18n-provider";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useResolvedTheme } from "@/hooks/use-theme";
import { brandLockup } from "@/shared/brand";
import { openUrl, storeListingUrl } from "@/shared/browser-links";
import { extensionBlockMessage } from "@/shared/extension-blocks";

const LOGO_HEIGHT_CLASS = "h-[22px]";

export const BlockedView = () => {
  const { t, locale } = useI18n();
  const { state } = useExtensionState();
  const theme = useResolvedTheme(state.settings.appearance);
  const message = extensionBlockMessage(state.extensionBlock, locale);

  return (
    <main className="flex h-full flex-col bg-canvas px-4 pb-4">
      <header className="mx-auto flex h-14 w-full max-w-xl items-center">
        <img src={brandLockup(theme === "dark" ? "white" : "blue")} alt="Nowly" className={`${LOGO_HEIGHT_CLASS} w-auto select-none`} draggable={false} />
      </header>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-3 pt-4">
        <span className="flex size-11 items-center justify-center rounded-md bg-danger-soft text-danger">
          <RiShieldCrossLine className="size-5" />
        </span>
        <h1 className="text-headline-sm font-medium tracking-[-0.3px] text-balance">{t("blocked.title")}</h1>
        {message ? <p className="whitespace-pre-line text-body-sm">{message}</p> : null}
        <p className="text-body-sm text-muted">{t("blocked.note")}</p>
      </div>
      <Button className="mx-auto w-full max-w-xl" icon={<RiExternalLinkLine className="size-4" />} onClick={() => openUrl(storeListingUrl())}>
        {t("blocked.update")}
      </Button>
    </main>
  );
};