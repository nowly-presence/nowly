import { useState } from "react";
import { RiAddLine, RiArrowLeftLine, RiScissorsCutLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { readableName } from "@/lib/readable-name";
import { isImageVariable } from "@nowly/presence-creator/creator-activity";
import { resolveVariableValues } from "@nowly/presence-creator/creator-derived";
import { addVariable, createVariable, creatorId, toIdentifier } from "@nowly/presence-creator/creator-draft";
import { VARIABLES_PER_PAGE_MAX } from "@nowly/presence-creator/creator-schema";
import { applyTextSteps, createTextStep, TEXT_STEPS_MAX, textStepValid } from "@nowly/presence-creator/creator-text-steps";
import type { CreatorPage, CreatorSource, CreatorTextStep, CreatorTextStepKind, CreatorVariable } from "@nowly/presence-creator/creator-types";
import { BlockSentence, BlockStack, BlockStatic, blockRowClass, HatBlock, StepBlock } from "@/components/shared/block-stack";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { Input } from "@/ui/input";
import { Sheet } from "@/ui/sheet";
import { SortableList } from "@/ui/sortable-list";
import { SplitPartsPanel, splitPartName } from "@/features/creator/pages/derive/split-parts-panel";
import { toneOf } from "@/features/creator/pages/derive/text-step-catalogue";
import { TextStepPalette } from "@/features/creator/pages/derive/text-step-palette";
import { TextStepSentence } from "@/features/creator/pages/derive/text-step-sentence";
import { ResultChip, TransformPreview } from "@/features/creator/pages/derive/transform-preview";

export type TransformTarget = {
  from: CreatorVariable;
  editing?: CreatorVariable;
};

type Entry = {
  key: string;
  step: CreatorTextStep;
};

type View = "stack" | "palette" | "parts";

const derivedSource = (from: CreatorVariable, steps: CreatorTextStep[]): CreatorSource => ({
  kind: "derived",
  from: from.id,
  steps
});

const Editor = ({ page, target, onClose, onChange }: {
  page: CreatorPage;
  target: TransformTarget;
  onClose: () => void;
  onChange: (page: CreatorPage) => void;
}) => {
  const { t } = useI18n();
  const { from, editing } = target;
  const [view, setView] = useState<View>("stack");
  const [entries, setEntries] = useState<Entry[]>(() =>
    editing?.source.kind === "derived"
      ? editing.source.steps.map((step) => ({
          key: creatorId(),
          step
        }))
      : []
  );
  const [sample, setSample] = useState(() => resolveVariableValues(page, (variable) => variable.sample)[from.name] ?? "");
  const [typedName, setTypedName] = useState<string | null>(editing ? readableName(editing.name) : null);

  const steps = entries.map((entry) => entry.step);

  const firstStep = steps[0];
  const defaultName =
    firstStep?.kind === "split"
      ? t("creator.derive.defaultName", {
          name: readableName(from.name),
          part: firstStep.index < 0 ? t("creator.derive.part.last") : firstStep.index
        })
      : t("creator.derive.defaultNameOther", { name: readableName(from.name) });
  const name = typedName ?? defaultName;
  const identifier = toIdentifier(name);
  const needsHttps = isImageVariable(from, page);
  const computed = applyTextSteps(sample || undefined, steps);
  const result = needsHttps && !computed?.startsWith("https://") ? undefined : computed;
  const capacity = VARIABLES_PER_PAGE_MAX - page.variables.length;
  const canSave = Boolean(identifier) && steps.length > 0 && steps.every(textStepValid) && (Boolean(editing) || capacity > 0);

  const setStep = (key: string, step: CreatorTextStep) => setEntries((current) => current.map((entry) => (entry.key === key ? { ...entry, step } : entry)));

  const add = (kind: CreatorTextStepKind) => {
    setEntries((current) => [
      ...current,
      {
        key: creatorId(),
        step: createTextStep(kind)
      }
    ]);
    setView("stack");
  };

  const save = () => {
    if (!editing) return onChange(addVariable(page, createVariable(identifier, derivedSource(from, steps))).page);

    const others = {
      ...page,
      variables: page.variables.filter((variable) => variable.id !== editing.id)
    };
    const { variable } = addVariable(others, {
      ...editing,
      name: identifier,
      source: derivedSource(from, steps)
    });
    onChange({
      ...page,
      variables: page.variables.map((entry) => (entry.id === editing.id ? variable : entry))
    });
  };

  const createParts = (separator: string, count: number) =>
    onChange(
      Array.from({ length: count }, (_, index) => index + 1).reduce(
        (current, position) =>
          addVariable(
            current,
            createVariable(
              splitPartName(from, position),
              derivedSource(from, [
                {
                  kind: "split",
                  separator,
                  index: position
                }
              ])
            )
          ).page,
        page
      )
    );

  const back = (
    <Button variant="secondary" className="flex-1" icon={<RiArrowLeftLine className="size-4" />} onClick={() => setView("stack")}>
      {t("creator.derive.back")}
    </Button>
  );

  return (
    <Sheet
      open
      onClose={onClose}
      hideClose={view !== "stack"}
      title={view === "palette" ? t("creator.derive.paletteTitle") : view === "parts" ? t("creator.derive.splitParts") : t("creator.derive.title")}
      description={
        view === "palette" ? t("creator.derive.paletteDescription") : view === "parts" ? t("creator.derive.splitPartsHint") : t("creator.derive.description")
      }
      closeLabel={t("action.close")}
      footer={
        view === "stack" ? (
          <>
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              {t("action.cancel")}
            </Button>
            <Button className="flex-1" disabled={!canSave} onClick={save}>
              {editing ? t("creator.derive.save") : t("creator.derive.create")}
            </Button>
          </>
        ) : (
          back
        )
      }
    >
      {view === "palette" && <TextStepPalette onPick={add} onSplitParts={() => setView("parts")} />}
      {view === "parts" && <SplitPartsPanel from={from} sample={sample} capacity={capacity} onCreate={createParts} />}
      {view === "stack" && (
        <div className="flex flex-col gap-5">
          <TransformPreview sample={sample} result={result} onSampleChange={setSample} />
          <BlockStack
            hat={
              <HatBlock
                action={
                  !editing && (
                    <Button size="sm" variant="muted" icon={<RiScissorsCutLine className="size-3.5" />} onClick={() => setView("parts")}>
                      {t("creator.derive.splitParts")}
                    </Button>
                  )
                }
              >
                <BlockSentence template={t("creator.derive.hat")} slots={{ source: <BlockStatic>{readableName(from.name)}</BlockStatic> }} />
              </HatBlock>
            }
          >
            <SortableList
              appearance="block"
              items={entries}
              getKey={(entry) => entry.key}
              onReorder={setEntries}
              label={t("creator.derive.title")}
              itemLabel={(entry) =>
                t(`creator.derive.step.${entry.step.kind}`)
                  .replace(/{[a-zA-Z]+}/g, "")
                  .replace(/s+/g, " ")
                  .trim()
              }
              handleLabel={t("creator.derive.drag")}
              rowClassName={(entry) => blockRowClass(toneOf(entry.step.kind), !textStepValid(entry.step))}
              renderItem={(entry) => (
                <StepBlock
                  tone={toneOf(entry.step.kind)}
                  error={textStepValid(entry.step) ? undefined : t(entry.step.kind === "regex" ? "creator.derive.error.pattern" : "creator.derive.error.fill")}
                  removeLabel={t("creator.derive.remove")}
                  onRemove={() => setEntries((current) => current.filter((item) => item.key !== entry.key))}
                >
                  <TextStepSentence step={entry.step} onChange={(step) => setStep(entry.key, step)} />
                </StepBlock>
              )}
            />
          </BlockStack>
          {entries.length === 0 ? <p className="-mt-3 px-1 text-label-md text-muted">{t("creator.derive.noSteps")}</p> : <ResultChip result={result} />}
          <Button
            variant="secondary"
            size="sm"
            icon={<RiAddLine className="size-3.5" />}
            disabled={entries.length >= TEXT_STEPS_MAX}
            onClick={() => setView("palette")}
          >
            {entries.length >= TEXT_STEPS_MAX
              ? t("creator.derive.maxSteps", { max: TEXT_STEPS_MAX })
              : t("creator.derive.add")}
          </Button>
          <Field
            label={t("creator.variables.name")}
            hint={
              identifier
                ? t("creator.variables.nameHint", { token: `{${identifier}}` })
                : t("creator.variables.nameEmpty")
            }
          >
            <Input value={name} onChange={(event) => setTypedName(event.target.value)} />
          </Field>
        </div>
      )}
    </Sheet>
  );
};

export const TransformSheet = ({ page, target, onClose, onChange }: {
  page: CreatorPage;
  target: TransformTarget | null;
  onClose: () => void;
  onChange: (page: CreatorPage) => void;
}) =>
  target && (
    <Editor
      key={`${target.from.id}:${target.editing?.id ?? ""}`}
      page={page}
      target={target}
      onClose={onClose}
      onChange={(next) => {
        onChange(next);
        onClose();
      }}
    />
  );