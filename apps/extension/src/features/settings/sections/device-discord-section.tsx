import { ConnectionRow } from "@/features/settings/connection-row";
import { useI18n } from "@/hooks/i18n-provider";
import { Group } from "@/ui/card";
import { Section } from "@/ui/section";

export const DeviceDiscordSection = () => {
  const { t } = useI18n();

  return (
    <Section title={t("link.deviceTitle")}>
      <Group>
        <ConnectionRow />
      </Group>
    </Section>
  );
};