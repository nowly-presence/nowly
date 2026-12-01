import { DiscordAppField } from "@/components/shared/discord-app-field";
import { useI18n } from "@/hooks/i18n-provider";
import { FieldError } from "@/features/custom-activity/custom-field-error";
import type { CustomActivitySectionProps } from "@/features/custom-activity/custom-activity-section-props";
import { Card } from "@/ui/card";
import { Section } from "@/ui/section";

export const CustomActivityDiscordSection = ({ draft, patch, errors }: CustomActivitySectionProps) => {
  const { t } = useI18n();

  return (
    <Section title={t("discordApp.section")}>
      <Card className="p-4">
        <DiscordAppField value={draft.discordAppId} onChange={(discordAppId) => patch({ discordAppId })} error={<FieldError error={errors.discordAppId} />} />
      </Card>
    </Section>
  );
};