import { DiscordAvatar } from "@/components/shared/discord-avatar";
import { useI18n } from "@/hooks/i18n-provider";
import type { AccountUser } from "@/shared/types";
import { Row } from "@/ui/row";

export const AccountIdentityRow = ({ user, onClick }: {
  user: AccountUser;
  onClick?: () => void;
}) => {
  const { t } = useI18n();

  return (
    <Row
      onClick={onClick}
      chevron={Boolean(onClick)}
      leading={<DiscordAvatar src={user.image} size={40} />}
      title={user.name}
      description={t("link.accountHint")}
    />
  );
};