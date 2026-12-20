import { useState } from "react";
import { RiArrowDownSLine, RiArrowRightSLine, RiCheckboxBlankCircleLine, RiCheckboxCircleFill, RiErrorWarningFill, RiInformationFill } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { pageSegments } from "@nowly/presence-creator/creator-draft";
import { CREATOR_STEPS, type CreatorDraft, type CreatorStep } from "@nowly/presence-creator/creator-types";
import { issuesForStep, type CreatorIssue } from "@nowly/presence-creator/creator-validation";
import { StepListSheet } from "@/components/shared/step-list-sheet";
import { STEP_META } from "@/features/creator/steps";
import { stepStatus, type StepStatus } from "@/features/creator/step-status";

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
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const pageIssues = issuesForStep(issues, "pages");

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const steps = CREATOR_STEPS.map((step) => ({
    value: step,
    title: t(STEP_META[step].title),
    status: <StatusIcon status={stepStatus(draft, issues, step)} count={issuesForStep(issues, step).length} />
  }));

  const pagesTree = (close: () => void) =>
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
                onClick={() => {
                  close();
                  onOpenPage(page.id);
                }}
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
    ));

  return (
    <StepListSheet
      steps={steps}
      current={current}
      onGoToStep={onGoToStep}
      onOpen={() => setExpanded(new Set())}
      renderExtra={(step, close) => (step === "pages" ? pagesTree(close) : null)}
      triggerClassName="rounded-r-none"
    />
  );
};