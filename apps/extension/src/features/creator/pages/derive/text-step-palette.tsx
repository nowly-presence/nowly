import { useState, type ReactNode } from "react";
import { RiArrowRightLine, RiScissorsCutLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { applyTextSteps } from "@nowly/presence-creator/creator-text-steps";
import type { CreatorTextStepKind } from "@nowly/presence-creator/creator-types";
import { BLOCK_TONES, type BlockTone } from "@/components/shared/block-stack";
import { Chip } from "@/ui/chip";
import { cn } from "@/ui/cn";
import { STEP_CATEGORIES, STEP_EXAMPLES, type StepCategory } from "@/features/creator/pages/derive/text-step-catalogue";
import { TextStepSentence } from "@/features/creator/pages/derive/text-step-sentence";

const PaletteRow = ({ tone, onClick, children }: { tone: BlockTone; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "flex w-full flex-col items-start gap-1.5 rounded-lg px-3 py-2.5 text-left transition-[filter] duration-150 hover:brightness-95 active:brightness-90",
      BLOCK_TONES[tone].block
    )}
  >
    {children}
  </button>
);

const ExampleLine = ({ kind }: {
  kind: CreatorTextStepKind;
}) => {
  const { t } = useI18n();
  const { input, step } = STEP_EXAMPLES[kind];
  const output = applyTextSteps(input, [step]);

  return (
    <span className="flex max-w-full items-center gap-1.5 text-label-md text-muted">
      <span className="truncate whitespace-pre">{input ?? t("creator.derive.empty")}</span>
      <RiArrowRightLine className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate whitespace-pre text-ink">{output ?? t("creator.derive.empty")}</span>
    </span>
  );
};

export const TextStepPalette = ({ onPick, onSplitParts }: {
  onPick: (kind: CreatorTextStepKind) => void;
  onSplitParts: () => void;
}) => {
  const { t } = useI18n();
  const [category, setCategory] = useState<StepCategory>("split");
  const current = STEP_CATEGORIES.find((entry) => entry.id === category) ?? STEP_CATEGORIES[0];

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label={t("creator.derive.paletteTitle")} className="flex flex-wrap gap-1.5">
        {STEP_CATEGORIES.map((entry) => (
          <Chip
            key={entry.id}
            active={entry.id === category}
            icon={<span className={cn("size-2 rounded-full", entry.id === category ? "bg-canvas" : BLOCK_TONES[entry.tone].dot)} aria-hidden />}
            onClick={() => setCategory(entry.id)}
          >
            {t(`creator.derive.category.${entry.id}`)}
          </Chip>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        {current.id === "split" && (
          <PaletteRow tone="primary" onClick={onSplitParts}>
            <span className="flex items-center gap-2 text-label-lg text-ink">
              <RiScissorsCutLine className="size-4 text-muted" aria-hidden />
              {t("creator.derive.splitParts")}
            </span>
            <span className="text-label-md text-muted">{t("creator.derive.splitPartsHint")}</span>
          </PaletteRow>
        )}
        {current.kinds.map((kind) => (
          <PaletteRow key={kind} tone={current.tone} onClick={() => onPick(kind)}>
            <TextStepSentence step={STEP_EXAMPLES[kind].step} readOnly />
            <ExampleLine kind={kind} />
          </PaletteRow>
        ))}
      </div>
    </div>
  );
};