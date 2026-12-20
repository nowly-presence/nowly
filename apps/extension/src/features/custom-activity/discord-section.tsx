import { DiscordAppField } from "@/components/shared/discord-app-field";
import { FieldError } from "@/features/custom-activity/field-error";
import type { CustomActivitySectionProps } from "@/features/custom-activity/section-props";

export const CustomActivityDiscordSection = ({ draft, patch, errors }: CustomActivitySectionProps) => (
  <DiscordAppField
    framed
    recommended
    value={draft.discordAppId}
    onChange={(discordAppId) => patch({ discordAppId })}
    error={<FieldError error={errors.discordAppId} />}
  />
);