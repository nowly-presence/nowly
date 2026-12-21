import { useMemo } from "react";
import { RiAddLine, RiCloseLine, RiEqualizerLine, RiInputField, RiListCheck2, RiToggleLine } from "@remixicon/react";
import type { ReactNode } from "react";
import { useI18n } from "@/hooks/i18n-provider";
import { textIn } from "@nowly/presence-creator/creator-draft";
import { writtenLocales } from "@nowly/presence-creator/creator-files";
import { createChoice, createOption, OPTION_CHOICES_MAX, OPTION_TEXT_MAX_LENGTH, OPTION_TYPES, OPTION_VALUE_MAX_LENGTH } from "@nowly/presence-creator/creator-options";
import type { CreatorDraft, CreatorOption, CreatorOptionType, LocalizedText } from "@nowly/presence-creator/creator-types";
import { issuesForStep, validateDraft } from "@nowly/presence-creator/creator-validation";
import type { LongLocale } from "@/shared/locales";
import { Button } from "@/ui/button";
import { Group } from "@/ui/card";
import { Field } from "@/ui/field";
import { Frame } from "@/ui/frame";
import { Input } from "@/ui/input";
import { NumberInput } from "@/ui/number-input";
import { SwitchRow } from "@/ui/row";
import { Select } from "@/ui/select";
import { CreatorLocaleSelect, useEditLocale } from "@/features/creator/locale-tabs";
import { Tool } from "@/components/shared/tool";

const IDENTIFIER_MAX_LENGTH = 32;

const setText = (text: LocalizedText, locale: LongLocale, value: string): LocalizedText => ({
  ...text,
  [locale]: value
});

const TYPE_ICONS: Record<CreatorOptionType, ReactNode> = {
  boolean: <RiToggleLine className="size-4" />,
  input: <RiInputField className="size-4" />,
  select: <RiListCheck2 className="size-4" />,
  slider: <RiEqualizerLine className="size-4" />
};

const isOptionType = (value: string): value is CreatorOptionType => (OPTION_TYPES as readonly string[]).includes(value);

export const OptionEditor = ({ draft, option, onChange }: {
  draft: CreatorDraft;
  option: CreatorOption;
  onChange: (option: CreatorOption) => void;
}) => {
  const { t } = useI18n();
  const base = draft.baseLocale;
  const locales = writtenLocales(draft);
  const [active, setLocale] = useEditLocale(locales, base);
  const incomplete = useMemo(() => new Set(issuesForStep(validateDraft(draft), "options").flatMap((issue) => (issue.locale ? [issue.locale] : []))), [draft]);
  const translating = active !== base;
  const hint = (text: LocalizedText) => (translating ? textIn(text, base) : "");
  const filled = option.choices.filter((choice) => choice.value.trim());

  const changeType = (type: CreatorOptionType) =>
    onChange({
      ...createOption(type),
      id: option.id,
      name: option.name,
      label: option.label,
      description: option.description
    });

  return (
    <div className="flex flex-col gap-3">
      <Tool name="add_option">
        <Frame title={t("creator.options.typeTitle")} description={t("creator.options.typeHint")}>
          <Field label={t("creator.options.typeField")}>
            <Select
              aria-label={t("creator.options.typeField")}
              value={option.type}
              onChange={(value) => {
                if (isOptionType(value) && value !== option.type) changeType(value);
              }}
              options={OPTION_TYPES.map((type) => ({
                value: type,
                label: t(`creator.options.type.${type}`),
                hint: t(`creator.options.typeDesc.${type}`),
                icon: TYPE_ICONS[type]
              }))}
            />
          </Field>
          {option.type === "boolean" && (
            <Field label={t("creator.options.default")}>
              <Group>
                <SwitchRow
                  title={t("creator.options.enabled")}
                  checked={option.defaultValue === "true"}
                  label={t("creator.options.defaultOn")}
                  onChange={(checked) =>
                    onChange({
                      ...option,
                      defaultValue: String(checked)
                    })
                  }
                />
              </Group>
            </Field>
          )}
        </Frame>
      </Tool>

      <Frame
        title={t("creator.options.displayTitle")}
        description={t("creator.options.displayHint")}
        action={<CreatorLocaleSelect locales={locales} value={active} onChange={setLocale} incomplete={incomplete} />}
      >
        <Field label={t("creator.options.label")}>
          <Input
            value={option.label[active] ?? ""}
            maxLength={OPTION_TEXT_MAX_LENGTH}
            placeholder={hint(option.label) || t("creator.options.labelPlaceholder")}
            onChange={(event) =>
              onChange({
                ...option,
                label: setText(option.label, active, event.target.value)
              })
            }
          />
        </Field>
        <Field label={t("creator.options.descriptionField")} optional={t("creator.texts.optional")}>
          <Input
            value={option.description[active] ?? ""}
            maxLength={OPTION_TEXT_MAX_LENGTH * 2}
            placeholder={hint(option.description) || t("creator.options.descriptionPlaceholder")}
            onChange={(event) =>
              onChange({
                ...option,
                description: setText(option.description, active, event.target.value)
              })
            }
          />
        </Field>
      </Frame>

      <Frame title={t("creator.options.name")} description={t("creator.options.nameFrameHint")}>
        <Field label={t("creator.options.nameField")} hint={t("creator.options.nameHint")}>
          <Input
            value={option.name}
            maxLength={IDENTIFIER_MAX_LENGTH}
            placeholder={t("creator.options.namePlaceholder")}
            onChange={(event) =>
              onChange({
                ...option,
                name: event.target.value.replace(/[^a-zA-Z0-9]/g, "")
              })
            }
          />
        </Field>
      </Frame>

      {option.type === "input" && (
        <Frame title={t("creator.options.default")} description={t("creator.texts.optional")}>
          <Input
            aria-label={t("creator.options.default")}
            value={option.defaultValue}
            maxLength={OPTION_VALUE_MAX_LENGTH}
            placeholder={t("creator.options.defaultPlaceholder")}
            onChange={(event) =>
              onChange({
                ...option,
                defaultValue: event.target.value
              })
            }
          />
        </Frame>
      )}

      {option.type === "select" && (
        <Frame title={t("creator.options.choices")}>
          <div className="flex flex-col gap-3">
            {option.choices.map((choice, index) => (
              <div key={choice.id} className="flex items-end gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <Input
                    aria-label={t("creator.options.choiceValue", { index: index + 1 })}
                    value={choice.value}
                    maxLength={OPTION_VALUE_MAX_LENGTH}
                    placeholder={t("creator.options.choiceValue", { index: index + 1 })}
                    onChange={(event) =>
                      onChange({
                        ...option,
                        choices: option.choices.map((entry) => (entry.id === choice.id ? { ...entry, value: event.target.value } : entry))
                      })
                    }
                  />
                  <Input
                    aria-label={t("creator.options.choiceLabel", { index: index + 1 })}
                    value={choice.label[active] ?? ""}
                    maxLength={OPTION_TEXT_MAX_LENGTH}
                    placeholder={hint(choice.label) || t("creator.options.choiceLabel", { index: index + 1 })}
                    onChange={(event) =>
                      onChange({
                        ...option,
                        choices: option.choices.map((entry) =>
                          entry.id === choice.id ? { ...entry, label: setText(entry.label, active, event.target.value) } : entry
                        )
                      })
                    }
                  />
                </div>
                {option.choices.length > 2 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("creator.options.removeChoice", { index: index + 1 })}
                    onClick={() =>
                      onChange({
                        ...option,
                        choices: option.choices.filter((entry) => entry.id !== choice.id)
                      })
                    }
                  >
                    <RiCloseLine className="size-4" />
                  </Button>
                )}
              </div>
            ))}
            {option.choices.length < OPTION_CHOICES_MAX && (
              <Button
                variant="link"
                className="self-start"
                icon={<RiAddLine className="size-3.5" />}
                onClick={() =>
                  onChange({
                    ...option,
                    choices: [
                      ...option.choices,
                      createChoice()
                    ]
                  })
                }
              >
                {t("creator.options.addChoice")}
              </Button>
            )}
          </div>
          {filled.length > 1 && (
            <Field label={t("creator.options.default")}>
              <Select
                aria-label={t("creator.options.default")}
                value={filled.some((choice) => choice.value.trim() === option.defaultValue) ? option.defaultValue : filled[0].value.trim()}
                options={filled.map((choice) => ({
                  value: choice.value.trim(),
                  label: textIn(choice.label, base) || choice.value.trim()
                }))}
                onChange={(defaultValue) => onChange({ ...option, defaultValue })}
              />
            </Field>
          )}
        </Frame>
      )}

      {option.type === "slider" && (
        <Frame title={t("creator.options.valuesTitle")}>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("creator.options.min")}>
              <NumberInput
                value={option.min}
                max={option.max}
                placeholder="0"
                decreaseLabel={t("creator.options.decrease")}
                increaseLabel={t("creator.options.increase")}
                onChange={(min) => onChange({ ...option, min })}
              />
            </Field>
            <Field label={t("creator.options.max")}>
              <NumberInput
                value={option.max}
                min={option.min}
                placeholder="100"
                decreaseLabel={t("creator.options.decrease")}
                increaseLabel={t("creator.options.increase")}
                onChange={(max) => onChange({ ...option, max })}
              />
            </Field>
            <Field label={t("creator.options.step")}>
              <NumberInput
                value={option.step}
                min={0}
                step={1}
                placeholder="1"
                decreaseLabel={t("creator.options.decrease")}
                increaseLabel={t("creator.options.increase")}
                onChange={(step) => onChange({ ...option, step })}
              />
            </Field>
            <Field label={t("creator.options.default")}>
              <NumberInput
                value={Number(option.defaultValue) || 0}
                min={option.min}
                max={option.max}
                step={option.step}
                placeholder="0"
                decreaseLabel={t("creator.options.decrease")}
                increaseLabel={t("creator.options.increase")}
                onChange={(value) =>
                  onChange({
                    ...option,
                    defaultValue: String(value)
                  })
                }
              />
            </Field>
          </div>
        </Frame>
      )}
    </div>
  );
};