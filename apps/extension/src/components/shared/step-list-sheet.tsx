import { useState, type ReactNode } from "react";
import { RiArrowDownSLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Sheet } from "@/ui/sheet";

export type StepListItem<T extends string> = {
  value: T;
  title: string;
  status?: ReactNode;
};

export const StepListSheet = <T extends string>({ steps, current, onGoToStep, onOpen, renderExtra, triggerClassName }: {
  steps: StepListItem<T>[];
  current: T;
  onGoToStep: (step: T) => void;
  onOpen?: () => void;
  renderExtra?: (step: T, close: () => void) => ReactNode;
  triggerClassName?: string;
}) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const index = steps.findIndex((step) => step.value === current);
  const title = steps[index]?.title ?? "";
  const close = () => setOpen(false);

  return (
    <>
      <Button
        variant="ghost"
        className={cn("min-w-0", triggerClassName)}
        onClick={() => {
          onOpen?.();
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-label={`${t("creator.progress", {
          step: index + 1,
          total: steps.length
        })}, ${title}`}
      >
        <span className="truncate">{title}</span>
        <span className="shrink-0 text-label-md text-muted tabular-nums">
          {index + 1}/{steps.length}
        </span>
        <RiArrowDownSLine className="size-4 shrink-0 text-muted" />
      </Button>
      <Sheet open={open} onClose={close} title={t("creator.stepSheet.title")} closeLabel={t("action.close")}>
        <ol className="flex flex-col">
          {steps.map((step, position) => {
            const active = step.value === current;

            return (
              <li key={step.value} className="flex gap-3">
                <span className="flex flex-col items-center">
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full text-label-md font-medium",
                      active ? "bg-primary text-on-primary" : position < index ? "bg-primary-soft text-primary" : "bg-hover text-muted"
                    )}
                  >
                    {position + 1}
                  </span>
                  {position < steps.length - 1 && <span className="my-1 w-0.5 flex-1 rounded-full bg-line-strong" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col pb-4">
                  <button
                    type="button"
                    aria-current={active ? "step" : undefined}
                    onClick={() => {
                      close();
                      onGoToStep(step.value);
                    }}
                    className="flex min-h-7 items-center justify-between gap-2 text-left"
                  >
                    <span className={cn("truncate text-label-lg font-medium", active && "text-primary")}>{step.title}</span>
                    {step.status}
                  </button>
                  {renderExtra?.(step.value, close)}
                </span>
              </li>
            );
          })}
        </ol>
      </Sheet>
    </>
  );
};