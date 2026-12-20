import { RiCheckLine } from "@remixicon/react";
import { DiscordAvatar } from "@/components/shared/discord-avatar";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { ALL_DISCORD_ACCOUNTS } from "@/shared/discord-accounts";
import type { DiscordProfileSnapshot } from "@/shared/types";
import { Group } from "@/ui/card";
import { Row } from "@/ui/row";

const AVATAR_SIZE = 40;
const STACKED_AVATAR_SIZE = 26;

export const DiscordAvatarStack = ({ accounts, size }: { accounts: DiscordProfileSnapshot[]; size: number }) => (
  <span
    style={{
      width: size,
      height: size
    }}
    className="relative shrink-0"
  >
    {accounts.slice(0, 2).map((account, index) => (
      <span key={account.id} className={index === 0 ? "absolute top-0 left-0 flex" : "absolute right-0 bottom-0 flex"}>
        <DiscordAvatar profile={account} size={Math.round((size * STACKED_AVATAR_SIZE) / AVATAR_SIZE)} className="ring-2 ring-surface" />
      </span>
    ))}
  </span>
);

export const DiscordAccountPicker = ({ onSelected, bare = false }: {
  onSelected?: () => void;
  bare?: boolean;
}) => {
  const { state, refresh } = useExtensionState();
  const { t } = useI18n();
  const { nativeAccounts: accounts, nativeAccount: selected } = state.onboarding;

  const select = async (account: string) => {
    await sendMessage("SET_NATIVE_ACCOUNT", { account });
    await refresh.onboarding();
    onSelected?.();
  };

  const multiple = accounts.length > 1;

  const check = (value: string) => (value === selected ? <RiCheckLine className="size-5 text-primary" /> : null);

  const rows = (
    <>
      {accounts.map((account) => (
        <Row
          key={account.id}
          onClick={() => void select(account.id)}
          leading={<DiscordAvatar profile={account} size={AVATAR_SIZE} />}
          title={account.globalName ?? account.username}
          description={`@${account.username}`}
          trailing={check(account.id)}
        />
      ))}
      <Row
        onClick={multiple ? () => void select(ALL_DISCORD_ACCOUNTS) : undefined}
        className={multiple ? undefined : "opacity-60"}
        leading={<DiscordAvatarStack accounts={accounts} size={AVATAR_SIZE} />}
        title={t("discordAccounts.all")}
        description={
          multiple
            ? t("discordAccounts.allHint", { count: accounts.length })
            : t("discordAccounts.allNone")
        }
        trailing={check(ALL_DISCORD_ACCOUNTS)}
      />
    </>
  );

  return bare ? rows : <Group>{rows}</Group>;
};