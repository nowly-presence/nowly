import { useState } from "react";
import { RiArrowDownSLine, RiArrowRightSLine, RiCheckboxBlankCircleLine, RiCheckboxCircleFill, RiErrorWarningFill, RiInformationFill } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { pageSegments } from "@nowly/presence-creator/creator-draft";
import { CREATOR_STEPS, type CreatorDraft, type CreatorStep } from "@nowly/presence-creator/creator-types";
import { issuesForStep, type CreatorIssue } from "@nowly/presence-creator/creator-validation";
import { cn } from "@/ui/cn";
import { Sheet } from "@/ui/sheet";
import { STEP_META } from "@/features/creator/creator-steps";
import { stepStatus, type StepStatus } from "@/features/creator/creator-step-status";

type CreatorStepSheetProps = {
  draft: CreatorDraft;
  issues: CreatorIssue[];
  current: CreatorStep;
  onGoToStep: (step: CreatorStep) => void;
  onOpenPage: (id: string) => void;
};

const StatusIcon = ({ status, count }: {
  status: StepStatus;
  count: number;
}) => {
  const { t } = useI18n();

  if (status === "toFix") return <RiErrorWarningFill className="size-3.5 shrink-0 text-danger" aria-label={t("creator.review.toFix", { count })} />;
  if (status === "empty") return <RiCheckboxBlankCircleLine className="size-3.5 shrink-0 text-muted" aria-label={t("creator.review.noOptions")} />;
  if (status === "partial") return <RiInformationFill className="size-3.5 shrink-0 text-muted" aria-label={t("creator.review.essentialsDone")} />;

  return <RiCheckboxCircleFill className="size-3.5 shrink-0 text-success" aria-label={t("creator.review.complete")} />;
};

export const CreatorStepSheet = ({ draft, issues, current, onGoToStep, onOpenPage }: CreatorStepSheetProps) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const index = CREATOR_STEPS.indexOf(current);
  const pageIssues = issuesForStep(issues, "pages");

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const choose = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setExpanded(new Set());
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-label={`${t("creator.progress", {
          step: index + 1,
          total: CREATOR_STEPS.length
        })}, ${t(STEP_META[current].title)}`}
        className="flex h-9 min-w-0 items-center gap-2 rounded-full border border-line bg-surface pr-2.5 pl-1.5 text-label-md font-medium hover:bg-hover"
      >
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-label-sm text-on-primary">{index + 1}</span>
        <span className="truncate">{t(STEP_META[current].title)}</span>
        <RiArrowDownSLine className="size-4 shrink-0 text-muted" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("creator.stepSheet.title")} closeLabel={t("action.close")}>
        <ol className="flex flex-col">
          {CREATOR_STEPS.map((step, position) => {
            const active = step === current;
            const last = position === CREATOR_STEPS.length - 1;
            return (
              <li key={step} className="flex gap-3">
                <span className="flex flex-col items-center">
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full text-label-md font-medium",
                      active ? "bg-primary text-on-primary" : position < index ? "bg-primary-soft text-primary" : "bg-hover text-muted"
                    )}
                  >
                    {position + 1}
                  </span>
                  {!last && <span className="my-1 w-0.5 flex-1 rounded-full bg-line-strong" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col pb-4">
                  <button
                    type="button"
                    aria-current={active ? "step" : undefined}
                    onClick={() => choose(() => onGoToStep(step))}
                    className="flex min-h-7 items-center justify-between gap-2 text-left"
                  >
                    <span className={cn("truncate text-label-lg font-medium", active && "text-primary")}>{t(STEP_META[step].title)}</span>
                    <StatusIcon status={stepStatus(draft, issues, step)} count={issuesForStep(issues, step).length} />
                  </button>
                  {step === "pages" &&
                    pageSegments(draft).map((segment) => (
                      <span key={segment.folder?.id ?? `pages:${segment.pages[0]?.id}`} className="mt-1 flex flex-col gap-1">
                        {segment.folder && (
                          <button
                            type="button"
                            aria-expanded={expanded.has(segment.folder.id)}
                            aria-label={t("creator.folders.toggle", { name: segment.folder.name })}
                            onClick={() => toggle(segment.folder?.id ?? "")}
                            className="mt-1 flex items-center justify-between gap-2 rounded-md px-1 py-1 text-left hover:bg-hover"
                          >
                            <span className="flex min-w-0 items-center gap-1.5">
                              {expanded.has(segment.folder.id) ? (
                                <RiArrowDownSLine className="size-4 shrink-0 text-muted" />
                              ) : (
                                <RiArrowRightSLine className="size-4 shrink-0 text-muted" />
                              )}
                              <span className="truncate text-label-md font-medium text-muted">{segment.folder.name}</span>
                              <span className="text-label-md text-muted">{segment.pages.length}</span>
                            </span>
                            {!expanded.has(segment.folder.id) && segment.pages.some((page) => pageIssues.some((issue) => issue.page === page.name)) && (
                              <StatusIcon
                                status="toFix"
                                count={segment.pages.reduce((total, page) => total + pageIssues.filter((issue) => issue.page === page.name).length, 0)}
                              />
                            )}
                          </button>
                        )}
                        {(!segment.folder || expanded.has(segment.folder.id)) &&
                          segment.pages.map((page) => (
                            <span key={page.id} className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => choose(() => onOpenPage(page.id))}
                                className="min-w-0 flex-1 truncate rounded-md bg-hover px-3 py-2 text-left text-label-md hover:bg-press"
                              >
                                {page.name.trim() || t("creator.untitled")}
                              </button>
                              <StatusIcon
                                status={pageIssues.some((issue) => issue.page === page.name) ? "toFix" : "complete"}
                                count={pageIssues.filter((issue) => issue.page === page.name).length}
                              />
                            </span>
                          ))}
                      </span>
                    ))}
                </span>
              </li>
            );
          })}
        </ol>
      </Sheet>
    </>
  );
};