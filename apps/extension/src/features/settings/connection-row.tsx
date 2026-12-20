import { DiscordAvatar } from "@/components/shared/discord-avatar";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { connectionOf } from "@/lib/presence-status";
import { cn } from "@/ui/cn";
import { Row } from "@/ui/row";

const AVATAR_SIZE = 40;

const dotClass = {
  discord: "bg-success",
  "no-discord": "bg-muted",
  connecting: "bg-muted animate-pulse",
  "no-host": "bg-danger"
};

export const ConnectionRow = () => {
  const { state } = useExtensionState();
  const { t } = useI18n();
  const { push } = useNav();
  const connection = connectionOf(state.native);
  const profile = connection === "discord" ? state.onboarding.nativeProfile : null;

  return (
    <Row
      onClick={() => push({ name: "connection" })}
      chevron
      leading={
        <span className="relative flex shrink-0">
          <DiscordAvatar profile={profile} size={AVATAR_SIZE} />
          <span className={cn("absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-surface", dotClass[connection])} />
        </span>
      }
      title={profile ? (profile.globalName ?? profile.username) : t(`connection.state.${connection}`)}
      description={connection === "discord" ? t("link.viaDesktop") : t(`connection.hint.${connection}`)}
    />
  );
};