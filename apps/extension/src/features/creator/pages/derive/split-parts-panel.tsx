import { useState } from "react";
import { RiScissorsCutLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { toIdentifier } from "@nowly/presence-creator/creator-draft";
import { applyTextSteps, TEXT_STEP_PARAM_MAX } from "@nowly/presence-creator/creator-text-steps";
import type { CreatorVariable } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Group } from "@/ui/card";
import { Field } from "@/ui/field";
import { Input } from "@/ui/input";
import { Row } from "@/ui/row";
import { Segmented } from "@/ui/segmented";

const COUNT_OPTIONS = [2, 3, 4, 5, 6];
const DEFAULT_SEPARATOR = " - ";

export const splitPartName = (from: CreatorVariable, position: number): string => toIdentifier(`${from.name} ${position}`);

export const SplitPartsPanel = ({ from, sample, capacity, onCreate }: {
  from: CreatorVariable;
  sample: string;
  capacity: number;
  onCreate: (separator: string, count: number) => void;
}) => {
  const { t } = useI18n();
  const [separator, setSeparator] = useState(DEFAULT_SEPARATOR);
  const counts = COUNT_OPTIONS.filter((value) => value <= capacity);

  const [count, setCount] = useState(() => Math.max(counts[0] ?? 0, Math.min(counts[counts.length - 1] ?? 0, sample.split(DEFAULT_SEPARATOR).length)));
  const usable = separator.length > 0 && counts.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <Field label={t("creator.derive.parts.separator")} hint={t("creator.derive.parts.separatorHint")}>
        <Input value={separator} maxLength={TEXT_STEP_PARAM_MAX} onChange={(event) => setSeparator(event.target.value)} className="whitespace-pre" />
      </Field>
      <Segmented<string>
        label={t("creator.derive.parts.count")}
        value={String(count)}
        onChange={(value) => setCount(Number(value))}
        options={counts.map((value) => ({
          value: String(value),
          label: String(value)
        }))}
      />
      <Group>
        {Array.from({ length: count }, (_, index) => {
          const value = usable
            ? applyTextSteps(sample, [
                {
                  kind: "split",
                  separator,
                  index: index + 1
                }
              ])
            : undefined;
          return (
            <Row
              key={index}
              title={`{${splitPartName(from, index + 1)}}`}
              description={<span className="block truncate">{value ?? t("creator.derive.empty")}</span>}
            />
          );
        })}
      </Group>
      <Button disabled={!usable} icon={<RiScissorsCutLine className="size-4" />} onClick={() => onCreate(separator, count)}>
        {t("creator.derive.parts.create", { count })}
      </Button>
    </div>
  );
};