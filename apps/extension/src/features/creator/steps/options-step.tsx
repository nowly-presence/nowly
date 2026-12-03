import { useMemo } from "react";
import { RiAddLine, RiCloseLine, RiDeleteBinLine, RiEqualizerLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { textIn } from "@nowly/presence-creator/creator-draft";
import { writtenLocales } from "@nowly/presence-creator/creator-files";
import { addOption, createChoice, createOption, OPTION_CHOICES_MAX, OPTION_TEXT_MAX_LENGTH, OPTION_TYPES, OPTION_VALUE_MAX_LENGTH, OPTIONS_MAX, removeOption } from "@nowly/presence-creator/creator-options";
import type { CreatorDraft, CreatorOption, CreatorOptionType, LocalizedText } from "@nowly/presence-creator/creator-types";
import { issuesForStep, validateDraft } from "@nowly/presence-creator/creator-validation";
import type { LongLocale } from "@/shared/locales";
import { Button } from "@/ui/button";
import { Group } from "@/ui/card";
import { EmptyState } from "@/ui/empty-state";
import { Field } from "@/ui/field";
import { Input } from "@/ui/input";
import { NumberInput } from "@/ui/number-input";
import { SwitchRow } from "@/ui/row";
import { Select } from "@/ui/select";
import { CreatorLocaleTabs, useEditLocale } from "@/features/creator/creator-locale-tabs";
import type { DraftUpdate } from "@/features/creator/use-draft-editor";

const setText = (text: LocalizedText, locale: LongLocale, value: string): LocalizedText => ({
  ...text,
  [locale]: value
});

const OptionCard = ({ draft, option, active, onChange, onRemove }: {
  draft: CreatorDraft;
  option: CreatorOption;
  active: LongLocale;
  onChange: (option: CreatorOption) => void;
  onRemove: () => void;
}) => {
  const { t } = useI18n();
  const base = draft.baseLocale;
  const translating = active !== base;
  const hint = (text: LocalizedText) => (translating ? textIn(text, base) : "");
  const title = textIn(option.label, base) || option.name || t("creator.options.untitled");
  const filled = option.choices.filter((choice) => choice.value.trim());

  return (
    <Group>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0">
            <span className="block truncate text-label-lg font-medium">{title}</span>
            <span className="block text-label-md text-muted">{t(`creator.options.type.${option.type}`)}</span>
          </span>
          <Button variant="ghost" size="icon" aria-label={t("creator.options.remove", { name: title })} onClick={onRemove}>
            <RiDeleteBinLine className="size-4" />
          </Button>
        </div>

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

        <Field label={t("creator.options.name")} hint={t("creator.options.nameHint")}>
          <Input
            value={option.name}
            maxLength={32}
            placeholder={t("creator.options.namePlaceholder")}
            onChange={(event) =>
              onChange({
                ...option,
                name: event.target.value.replace(/[^a-zA-Z0-9]/g, "")
              })
            }
          />
        </Field>

        {option.type === "boolean" && (
          <Group>
            <SwitchRow
              title={t("creator.options.defaultOn")}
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
        )}

        {option.type === "input" && (
          <Field label={t("creator.options.default")} optional={t("creator.texts.optional")}>
            <Input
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
          </Field>
        )}

        {option.type === "select" && (
          <>
            <Field label={t("creator.options.choices")}>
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
            </Field>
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
          </>
        )}

        {option.type === "slider" && (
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
        )}
      </div>
    </Group>
  );
};

export const OptionsStep = ({ draft, update }: {
  draft: CreatorDraft;
  update: DraftUpdate;
}) => {
  const { t } = useI18n();
  const base = draft.baseLocale;
  const locales = writtenLocales(draft);
  const [active, setLocale] = useEditLocale("options", locales, base);
  const incomplete = useMemo(() => new Set(issuesForStep(validateDraft(draft), "options").flatMap((issue) => (issue.locale ? [issue.locale] : []))), [draft]);

  const add = (type: CreatorOptionType) => update((current) => addOption(current, createOption(type)).draft);
  const change = (option: CreatorOption) =>
    update((current) => ({
      ...current,
      options: current.options.map((entry) => (entry.id === option.id ? option : entry))
    }));

  return (
    <div className="flex flex-col gap-4">
      <CreatorLocaleTabs locales={locales} value={active} base={base} onChange={setLocale} incomplete={incomplete} />
      {draft.options.length === 0 && (
        <Group>
          <EmptyState
            icon={<RiEqualizerLine className="size-5" />}
            title={t("creator.options.emptyTitle")}
            description={t("creator.options.emptyDescription")}
          />
        </Group>
      )}
      {draft.options.map((option) => (
        <OptionCard
          key={option.id}
          draft={draft}
          option={option}
          active={active}
          onChange={change}
          onRemove={() => update((current) => removeOption(current, option.id))}
        />
      ))}
      {draft.options.length < OPTIONS_MAX && (
        <div className="grid grid-cols-2 gap-2">
          {OPTION_TYPES.map((type) => (
            <Button key={type} variant="secondary" icon={<RiAddLine className="size-4" />} onClick={() => add(type)}>
              {t(`creator.options.type.${type}`)}
            </Button>
          ))}
        </div>
      )}
      {draft.options.length > 0 && <p className="px-1 text-label-md text-muted">{t("creator.options.usage")}</p>}
    </div>
  );
};