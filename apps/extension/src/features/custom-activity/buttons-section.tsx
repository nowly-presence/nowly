import { RiAddLine, RiCloseLine, RiLink } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { CUSTOM_BUTTON_LABEL_MAX_LENGTH, CUSTOM_BUTTONS_MAX } from "@/shared/custom-activity";
import type { CustomActivityButton } from "@/shared/types";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { Frame } from "@/ui/frame";
import { InputGroup, InputGroupAddon, InputGroupCounter, InputGroupInput } from "@/ui/input-group";
import { FieldError } from "@/features/custom-activity/field-error";
import type { CustomActivitySectionProps } from "@/features/custom-activity/section-props";

export const CustomActivityButtonsSection = ({ draft, patch, errors }: CustomActivitySectionProps) => {
  const { t } = useI18n();
  const { buttons } = draft;

  const update = (index: number, partial: Partial<CustomActivityButton>) =>
    patch({ buttons: buttons.map((button, position) => (position === index ? { ...button, ...partial } : button)) });

  return (
    <>
      {buttons.map((button, index) => (
        <Frame
          key={index}
          title={t("custom.button.title", { index: index + 1 })}
          action={
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={t("custom.button.remove")}
              title={t("custom.button.remove")}
              onClick={() => patch({ buttons: buttons.filter((_, position) => position !== index) })}
            >
              <RiCloseLine />
            </Button>
          }
        >
          <Field label={t("custom.button.label")} invalid={Boolean(errors[`button${index}Label`])}>
            <InputGroup>
              <InputGroupInput
                value={button.label}
                maxLength={CUSTOM_BUTTON_LABEL_MAX_LENGTH}
                placeholder={t("custom.button.labelPlaceholder")}
                onChange={(event) => update(index, { label: event.target.value })}
              />
              <InputGroupCounter length={button.label.length} max={CUSTOM_BUTTON_LABEL_MAX_LENGTH} />
            </InputGroup>
            <FieldError error={errors[`button${index}Label`]} />
          </Field>
          <Field label={t("custom.button.url")} invalid={Boolean(errors[`button${index}Url`])}>
            <InputGroup>
              <InputGroupAddon className="pr-0 [&>svg]:size-4">
                <RiLink />
              </InputGroupAddon>
              <InputGroupInput
                type="url"
                inputMode="url"
                value={button.url}
                placeholder="https://"
                onChange={(event) => update(index, { url: event.target.value })}
              />
            </InputGroup>
            <FieldError error={errors[`button${index}Url`]} />
          </Field>
        </Frame>
      ))}
      {buttons.length < CUSTOM_BUTTONS_MAX && (
        <Frame
          empty={buttons.length === 0}
          title={t("custom.editor.buttonsSection")}
          description={
            buttons.length === 0
              ? t("custom.button.hint", { count: CUSTOM_BUTTONS_MAX })
              : t("custom.button.remaining", { count: CUSTOM_BUTTONS_MAX - buttons.length })
          }
          action={
            <Button
              size="sm"
              variant="secondary"
              icon={<RiAddLine />}
              onClick={() =>
                patch({
                  buttons: [
                    ...buttons,
                    {
                      label: "",
                      url: ""
                    }
                  ]
                })
              }
            >
              {t("custom.button.add")}
            </Button>
          }
        />
      )}
    </>
  );
};