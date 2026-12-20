import type { ReactNode } from "react";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { CUSTOM_ACTIVITY_TYPES, CUSTOM_TEXT_MAX_LENGTH } from "@/shared/custom-activity";
import type { CustomActivityType } from "@/shared/types";
import { Field } from "@/ui/field";
import { Frame } from "@/ui/frame";
import { InfoTooltip } from "@/ui/info-tooltip";
import { InputGroup, InputGroupAddon, InputGroupCounter, InputGroupInput } from "@/ui/input-group";
import { Select } from "@/ui/select";
import { FieldError } from "@/features/custom-activity/field-error";
import type { CustomActivitySectionProps } from "@/features/custom-activity/section-props";

const TYPE_LABELS: Record<CustomActivityType, MessageKey> = {
  0: "activity.type.playing",
  2: "activity.type.listening",
  3: "activity.type.watching",
  5: "activity.type.competing"
};

const isActivityType = (value: number): value is CustomActivityType => CUSTOM_ACTIVITY_TYPES.some((type) => type === value);

const TextInput = ({ value, placeholder, onChange, invalid, addon }: {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  addon?: ReactNode;
}) => (
  <InputGroup>
    <InputGroupInput
      value={value}
      maxLength={CUSTOM_TEXT_MAX_LENGTH}
      placeholder={placeholder}
      aria-invalid={invalid}
      onChange={(event) => onChange(event.target.value)}
    />
    {addon && <InputGroupAddon className="pr-0">{addon}</InputGroupAddon>}
    <InputGroupCounter length={value.length} max={CUSTOM_TEXT_MAX_LENGTH} />
  </InputGroup>
);

export const CustomActivityTextSection = ({ draft, patch, errors }: CustomActivitySectionProps) => {
  const { t } = useI18n();

  return (
    <Frame title={t("custom.editor.textSection")}>
      <Field label={t("custom.field.name")} hint={draft.type === 0 ? t("custom.field.nameHint") : undefined} invalid={Boolean(errors.name)}>
        <TextInput
          value={draft.name}
          placeholder={t("custom.field.namePlaceholder")}
          invalid={Boolean(errors.name)}
          addon={draft.type !== 0 ? <InfoTooltip label={t("detail.information")} text={t("custom.field.nameTooltip")} /> : undefined}
          onChange={(name) => patch({ name })}
        />
        <FieldError error={errors.name} />
      </Field>
      <Field label={t("custom.field.type")} hint={t("custom.field.typeHint")}>
        <Select
          aria-label={t("custom.field.type")}
          value={String(draft.type)}
          options={CUSTOM_ACTIVITY_TYPES.map((type) => ({
            value: String(type),
            label: t(TYPE_LABELS[type])
          }))}
          onChange={(value) => {
            const type = Number(value);
            if (isActivityType(type)) patch({ type });
          }}
        />
      </Field>
      <Field label={t("custom.field.details")} hint={t("custom.field.detailsHint")} invalid={Boolean(errors.details)}>
        <TextInput
          value={draft.details}
          placeholder={t("custom.field.detailsPlaceholder")}
          invalid={Boolean(errors.details)}
          onChange={(details) => patch({ details })}
        />
        <FieldError error={errors.details} />
      </Field>
      <Field label={t("custom.field.state")} hint={t("custom.field.stateHint")} invalid={Boolean(errors.state)}>
        <TextInput
          value={draft.state}
          placeholder={t("custom.field.statePlaceholder")}
          invalid={Boolean(errors.state)}
          onChange={(state) => patch({ state })}
        />
        <FieldError error={errors.state} />
      </Field>
    </Frame>
  );
};