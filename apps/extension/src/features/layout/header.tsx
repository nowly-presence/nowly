import { useState, type ReactNode } from "react";
import { RiPauseLine, RiPlayFill } from "@remixicon/react";
import { DiscordAccountPicker, DiscordAvatarStack } from "@/components/shared/discord-account-picker";
import { DiscordAvatar } from "@/components/shared/discord-avatar";
import { ALL_DISCORD_ACCOUNTS } from "@/shared/discord-accounts";
import { Sheet } from "@/ui/sheet";
import { Wordmark } from "@/components/shared/wordmark";
import { cn } from "@/ui/cn";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { connectionOf } from "@/lib/presence-status";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { NewYearCountdown } from "@/features/layout/new-year-countdown";

const ACCOUNT_AVATAR_SIZE = 30;

const dotClass = {
  discord: "bg-success",
  "no-discord": "bg-muted",
  connecting: "bg-muted animate-pulse",
  "no-host": "bg-danger"
};

export const Header = ({ theme, extra }: {
  theme: "light" | "dark";
  extra?: ReactNode;
}) => {
  const { state, updateSettings } = useExtensionState();
  const { t } = useI18n();
  const { push } = useNav();
  const connection = connectionOf(state.native);
  const paused = state.settings.presencePaused === true;
  const [picking, setPicking] = useState(false);
  const { nativeAccounts: accounts, nativeAccount: selected } = state.onboarding;
  const close = () => setPicking(false);

  return (
    <header data-cosmetic="header" className="sticky top-0 z-20 h-14 bg-bar backdrop-blur-md">
      <div className="mx-auto flex h-full w-full max-w-xl items-center justify-between gap-3 px-4">
        <Wordmark theme={theme} />
        <div className="flex items-center gap-1.5">
          {connection === "discord" && accounts.length > 1 && (
            <button
              type="button"
              data-cosmetic="button"
              onClick={() => setPicking(true)}
              aria-label={t("discordAccounts.switch")}
              title={t("discordAccounts.switch")}
              className="flex size-8 items-center justify-center rounded-full border border-line bg-surface transition-colors hover:border-line-strong"
            >
              {selected === ALL_DISCORD_ACCOUNTS ? (
                <DiscordAvatarStack accounts={accounts} size={ACCOUNT_AVATAR_SIZE} />
              ) : (
                <DiscordAvatar profile={accounts.find(({ id }) => id === selected)} size={ACCOUNT_AVATAR_SIZE} />
              )}
            </button>
          )}
          <NewYearCountdown />
          <button
            type="button"
            data-cosmetic="button"
            onClick={() => push({ name: "connection" })}
            className="flex h-8 items-center gap-2 rounded-full border border-line bg-surface px-3 text-label-md font-medium text-ink transition-colors hover:border-line-strong"
          >
            <span className={cn("size-1.5 rounded-full", dotClass[connection])} />
            {t(`header.${connection}`)}
          </button>
          {extra}
          <button
            type="button"
            data-cosmetic="button"
            onClick={() => void updateSettings({ presencePaused: !paused })}
            aria-pressed={paused}
            aria-label={paused ? t("action.resume") : t("header.pause")}
            title={paused ? t("action.resume") : t("header.pause")}
            className={cn(
              "flex size-8 items-center justify-center rounded-full border transition-colors",
              paused ? "border-ink bg-ink text-canvas" : "border-line bg-surface text-ink hover:border-line-strong"
            )}
          >
            {paused ? <RiPlayFill /> : <RiPauseLine />}
          </button>
        </div>
      </div>
      <Sheet open={picking} onClose={close} title={t("discordAccounts.title")} closeLabel={t("discordAccounts.close")}>
        <DiscordAccountPicker onSelected={close} />
      </Sheet>
    </header>
  );
};