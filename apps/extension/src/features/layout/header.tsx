import type { ReactNode } from "react";
import { DiscordAvatarStack } from "@/components/shared/discord-account-picker";
import { DiscordAvatar } from "@/components/shared/discord-avatar";
import { ALL_DISCORD_ACCOUNTS } from "@/shared/discord-accounts";
import { Wordmark } from "@/components/shared/wordmark";
import { FeatureReveal } from "@/components/shared/feature-reveal";
import { DISCORD_ACCOUNTS_REVEAL } from "@/shared/feature-reveal";
import { cn } from "@/ui/cn";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { connectionOf } from "@/lib/presence-status";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { NewYearCountdown } from "@/features/layout/new-year-countdown";

const ACCOUNT_AVATAR_SIZE = 22;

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
  const { state } = useExtensionState();
  const { t } = useI18n();
  const { push, setTab } = useNav();
  const connection = connectionOf(state.native);
  const { nativeAccounts: accounts, nativeAccount: selected, nativeProfile: profile } = state.onboarding;
  const shown = connection === "discord";

  return (
    <header data-cosmetic="header" className="sticky top-0 z-20 h-14 bg-bar backdrop-blur-md in-data-stuck:bg-transparent! in-data-stuck:backdrop-blur-none">
      <div className="mx-auto flex h-full w-full max-w-xl items-center justify-between gap-3 px-4">
        <Wordmark theme={theme} />
        <div className="flex items-center gap-1.5">
          <FeatureReveal {...DISCORD_ACCOUNTS_REVEAL} chained text={t("reveal.discordAccounts")} hint={t("reveal.discordAccountsHint")}>
            <button
              type="button"
              data-cosmetic="button"
              onClick={() => {
                setTab("settings");
                push({ name: "connection" });
              }}
              className="flex h-8 items-center gap-2 rounded-full border border-line bg-surface pr-3 pl-1.5 text-label-md font-medium text-ink transition-colors hover:border-line-strong"
            >
              <span className="relative flex shrink-0">
                {shown && selected === ALL_DISCORD_ACCOUNTS && accounts.length > 1 ? (
                  <DiscordAvatarStack accounts={accounts} size={ACCOUNT_AVATAR_SIZE} />
                ) : (
                  <DiscordAvatar profile={shown ? (accounts.find(({ id }) => id === selected) ?? profile) : null} size={ACCOUNT_AVATAR_SIZE} />
                )}
                <span className={cn("absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-surface", dotClass[connection])} />
              </span>
              {t(`header.${connection}`)}
            </button>
          </FeatureReveal>
          <NewYearCountdown />
          {extra}
          {extra}
        </div>
      </div>
    </header>
  );
};