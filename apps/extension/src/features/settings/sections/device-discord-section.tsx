import { ConnectionRow } from "@/features/settings/connection-row";
import { AccountSection } from "@/features/settings/sections/account-section";
import { useI18n } from "@/hooks/i18n-provider";

export const DeviceDiscordSection = () => {
  const { t } = useI18n();

  return <AccountSection title={t("link.deviceTitle")} lead={<ConnectionRow />} />;
};