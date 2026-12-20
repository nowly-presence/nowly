import { RiLink } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { FieldError } from "@/features/custom-activity/field-error";
import type { CustomActivitySectionProps } from "@/features/custom-activity/section-props";
import { Field } from "@/ui/field";
import { Frame } from "@/ui/frame";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/ui/input-group";
import { LiveDot } from "@/ui/live-dot";

export const CustomActivityDetectionSection = ({ draft, patch, errors, detectedHost }: CustomActivitySectionProps & {
  detectedHost?: string;
}) => {
  const { t } = useI18n();
  return (
    <Frame title={t("custom.editor.detectionSection")}>
      <Field label={t("custom.field.detection")} hint={t("custom.field.detectionHint")} invalid={Boolean(errors.detectionUrl)}>
        <InputGroup>
          <InputGroupAddon className="pr-0 [&>svg]:size-4">
            <RiLink />
          </InputGroupAddon>
          <InputGroupInput
            type="url"
            inputMode="url"
            value={draft.detectionUrl}
            placeholder={t("custom.field.detectionPlaceholder")}
            onChange={(event) => patch({ detectionUrl: event.target.value })}
          />
        </InputGroup>
        <FieldError error={errors.detectionUrl} />
        {detectedHost && (
          <span className="flex items-center gap-1.5 text-label-md text-success">
            <LiveDot />
            {t("custom.live.detectedOn", { host: detectedHost })}
          </span>
        )}
      </Field>
    </Frame>
  );
};