import type { ReactNode } from "react";
import { useI18n } from "@/hooks/i18n-provider";
import { isTextPattern, TEXT_STEP_COUNT_MAX, TEXT_STEP_LAST_PART, TEXT_STEP_PARAM_MAX, TEXT_STEP_SPLIT_INDEX_MAX, TEXT_STEP_WORDS_MAX } from "@nowly/presence-creator/creator-text-steps";
import type { CreatorTextStep } from "@nowly/presence-creator/creator-types";
import { BlockInput, BlockSelect, BlockSentence, BlockStatic } from "@/components/shared/block-stack";

type PartMode = "first" | "second" | "last" | "number";

const PART_INDEX: Record<Exclude<PartMode, "number">, number> = {
  first: 1,
  second: 2,
  last: TEXT_STEP_LAST_PART
};
const NUMBER_PART_DEFAULT = 3;

const partMode = (index: number): PartMode => (index === 1 ? "first" : index === 2 ? "second" : index === TEXT_STEP_LAST_PART ? "last" : "number");

const toNumber = (value: string): number => (value === "" ? 0 : Number(value));

export const TextStepSentence = ({ step, readOnly = false, onChange }: {
  step: CreatorTextStep;
  readOnly?: boolean;
  onChange?: (step: CreatorTextStep) => void;
}) => {
  const { t } = useI18n();
  const change = (next: CreatorTextStep) => onChange?.(next);

  const text = (label: string, value: string, set: (value: string) => void, invalid = value.length === 0): ReactNode =>
    readOnly ? <BlockStatic>{value}</BlockStatic> : <BlockInput value={value} onChange={set} label={label} maxLength={TEXT_STEP_PARAM_MAX} invalid={invalid} />;

  const count = (value: number, max: number, set: (value: number) => void): ReactNode =>
    readOnly ? (
      <BlockStatic>{value}</BlockStatic>
    ) : (
      <BlockInput
        numeric
        value={Number.isFinite(value) && value > 0 ? value : ""}
        onChange={(next) => set(toNumber(next))}
        label={t("creator.derive.slot.count")}
        invalid={!(Number.isInteger(value) && value >= 1 && value <= max)}
      />
    );

  const slots = (): Record<string, ReactNode> => {
    switch (step.kind) {
      case "split": {
        const mode = partMode(step.index);
        const options = (["first", "second", "last", "number"] as const).map((value) => ({
          value,
          label: t(`creator.derive.part.${value}`)
        }));
        return {
          separator: text(t("creator.derive.slot.separator"), step.separator, (separator) => change({ ...step, separator })),
          part: readOnly ? (
            <BlockStatic>{t(`creator.derive.part.${mode}`)}</BlockStatic>
          ) : (
            <>
              <BlockSelect
                value={mode}
                options={options}
                label={t("creator.derive.slot.part")}
                onChange={(next) =>
                  change({
                    ...step,
                    index: next === "number" ? NUMBER_PART_DEFAULT : PART_INDEX[next as Exclude<PartMode, "number">]
                  })
                }
              />
              {mode === "number" && (
                <BlockInput
                  numeric
                  value={step.index > 0 ? step.index : ""}
                  onChange={(next) =>
                    change({
                      ...step,
                      index: toNumber(next)
                    })
                  }
                  label={t("creator.derive.slot.partNumber")}
                  invalid={!(Number.isInteger(step.index) && step.index >= 1 && step.index <= TEXT_STEP_SPLIT_INDEX_MAX)}
                />
              )}
            </>
          )
        };
      }
      case "before":
      case "after":
        return {
          separator: text(t("creator.derive.slot.separator"), step.separator, (separator) => change({ ...step, separator }))
        };
      case "between":
        return {
          start: text(t("creator.derive.slot.start"), step.start, (start) => change({ ...step, start })),
          end: text(t("creator.derive.slot.end"), step.end, (end) => change({ ...step, end }))
        };
      case "replace":
        return {
          find: text(t("creator.derive.slot.find"), step.find, (find) => change({ ...step, find })),
          with: text(
            t("creator.derive.slot.with"),
            step.with,
            (value) =>
              change({
                ...step,
                with: value
              }),
            false
          )
        };
      case "removePrefix":
      case "removeSuffix":
      case "fallback":
        return {
          text: text(t("creator.derive.slot.text"), step.text, (value) =>
            change({
              ...step,
              text: value
            })
          )
        };
      case "regex":
        return {
          pattern: text(
            t("creator.derive.slot.pattern"),
            step.pattern,
            (pattern) => change({ ...step, pattern }),
            step.pattern.length === 0 || !isTextPattern(step.pattern)
          )
        };
      case "truncate":
        return {
          count: count(step.count, TEXT_STEP_COUNT_MAX, (value) =>
            change({
              ...step,
              count: value
            })
          )
        };
      case "firstWords":
        return {
          count: count(step.count, TEXT_STEP_WORDS_MAX, (value) =>
            change({
              ...step,
              count: value
            })
          )
        };
      default:
        return {};
    }
  };

  return <BlockSentence template={t(`creator.derive.step.${step.kind}`)} slots={slots()} />;
};