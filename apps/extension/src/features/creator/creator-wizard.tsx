import { useMemo, useState } from "react";
import { RiArrowLeftLine, RiCloseLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { writtenLocales } from "@nowly/presence-creator/creator-files";
import { CREATOR_STEPS, type CreatorDraft, type CreatorStep } from "@nowly/presence-creator/creator-types";
import { issuesForStep, validateDraft } from "@nowly/presence-creator/creator-validation";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";
import { StepLayout } from "@/ui/step-layout";
import { CreatorIssueList } from "@/features/creator/creator-issue-list";
import { CreatorStepSheet } from "@/features/creator/creator-step-sheet";
import { STEP_META } from "@/features/creator/creator-steps";
import { useDraftEditor } from "@/features/creator/use-draft-editor";
import { usePageStaging } from "@/features/creator/use-page-staging";
import { IdentityStep } from "@/features/creator/steps/identity-step";
import { LanguageStep } from "@/features/creator/steps/language-step";
import { OptionsStep } from "@/features/creator/steps/options-step";
import { PagesStep } from "@/features/creator/steps/pages-step";
import { ReviewStep } from "@/features/creator/steps/review-step";
import { TextsStep } from "@/features/creator/steps/texts-step";
import { VisualsStep } from "@/features/creator/steps/visuals-step";

type CreatorWizardProps = {
  initial: CreatorDraft;
  takenSlugs: ReadonlySet<string>;
  persist: (draft: CreatorDraft) => Promise<void>;
  onExit: () => void;
};

export const CreatorWizard = ({ initial, takenSlugs, persist, onExit }: CreatorWizardProps) => {
  const { t } = useI18n();
  const { draft: saved, update: commit } = useDraftEditor(initial, persist);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  const [history, setHistory] = useState<
    {
      step: CreatorStep;
      pageId: string | null;
    }[]
  >([]);
  const staging = usePageStaging({
    saved,
    commit,
    editing: editingPageId !== null
  });
  const { draft, update, dirty } = staging;
  const index = CREATOR_STEPS.indexOf(draft.step);
  const issues = useMemo(() => validateDraft(draft, takenSlugs), [draft, takenSlugs]);
  const editingPage = draft.step === "pages" ? draft.pages.find((page) => page.id === editingPageId) : undefined;
  const stepIssues = issuesForStep(issues, draft.step).filter((issue) => !editingPage || issue.page === editingPage.name);

  const meta = STEP_META[draft.step];
  const show = (step: CreatorStep, pageId: string | null) => {
    staging.discard();
    commit({ step });
    setEditingPageId(pageId);
  };
  const open = (step: CreatorStep, pageId: string | null = null) => {
    setHistory([
      ...history,
      {
        step: draft.step,
        pageId: editingPage?.id ?? null
      }
    ]);
    show(step, pageId);
  };
  const goBack = () => {
    const previous = history.at(-1);
    setHistory(history.slice(0, -1));

    if (previous) show(previous.step, previous.pageId);
    else if (editingPage) show("pages", null);
    else onExit();
  };
  const leave = (action: () => void) => (dirty ? setPendingLeave(() => action) : action());
  const back = () => leave(goBack);
  const goTo = (step: CreatorStep) => open(step);
  const next = () => goTo(CREATOR_STEPS[Math.min(CREATOR_STEPS.length - 1, index + 1)]);
  const savePage = () => {
    staging.save();
    goBack();
  };
  const saveAndLeave = () => {
    const action = pendingLeave;
    setPendingLeave(null);
    staging.save();
    action?.();
  };
  const discardAndLeave = () => {
    const action = pendingLeave;
    setPendingLeave(null);
    staging.discard();
    action?.();
  };
  const props = { draft, update };
  const issueAction = (issue: {
    page?: string;
  }) => {
    const page = editingPage ? undefined : draft.pages.find((entry) => entry.name === issue.page);

    return page && draft.step === "pages" ? () => open("pages", page.id) : undefined;
  };
  const showLanguage = writtenLocales(draft).length > 1;

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 bg-canvas/90 px-2 backdrop-blur-md">
        <button
          type="button"
          onClick={back}
          className="flex h-9 w-fit items-center gap-1.5 rounded-md pr-2.5 pl-1.5 text-label-lg font-medium text-ink hover:bg-hover"
        >
          <RiArrowLeftLine className="size-5" />
          {t("action.back")}
        </button>
        <div className="flex min-w-0 items-stretch rounded-md border border-line bg-surface">
          <CreatorStepSheet
            draft={draft}
            issues={issues}
            current={draft.step}
            onGoToStep={(step) => leave(() => goTo(step))}
            onOpenPage={(id) => leave(() => open("pages", id))}
          />
          <span aria-hidden className="relative -my-px w-3 shrink-0 overflow-hidden">
            <span className="absolute inset-y-2.5 left-1/2 -translate-x-1/2 border-l border-dashed border-line-strong" />
            <span className="absolute -top-1.5 left-0 size-3 rounded-full border border-line bg-canvas" />
            <span className="absolute -bottom-1.5 left-0 size-3 rounded-full border border-line bg-canvas" />
          </span>
          <Button variant="ghost" size="icon" aria-label={t("creator.later")} title={t("creator.later")} onClick={() => leave(onExit)}>
            <RiCloseLine className="size-5" />
          </Button>
        </div>
      </header>

      <div key={draft.step} className="flex flex-1 animate-push flex-col px-4">
        <StepLayout
          icon={meta.icon}
          title={t(meta.title)}
          description={t(meta.description)}
          footer={
            <>
              {draft.step !== "review" && <CreatorIssueList issues={stepIssues} showLanguage={showLanguage} actionFor={issueAction} />}
              {editingPage
                ? dirty && (
                    <div className="flex gap-2">
                      <Button variant="secondary" className="flex-1" onClick={goBack}>
                        {t("action.cancel")}
                      </Button>
                      <Button className="flex-1" onClick={savePage}>
                        {t("action.save")}
                      </Button>
                    </div>
                  )
                : draft.step !== "review" && (
                    <Button onClick={next} disabled={stepIssues.length > 0}>
                      {t("creator.nextStep")}
                    </Button>
                  )}
            </>
          }
        >
          {draft.step === "visuals" && <VisualsStep {...props} />}
          {draft.step === "identity" && <IdentityStep {...props} />}
          {draft.step === "language" && <LanguageStep {...props} />}
          {draft.step === "texts" && <TextsStep {...props} />}
          {draft.step === "options" && <OptionsStep {...props} />}
          {draft.step === "pages" && <PagesStep {...props} editingId={editingPage?.id ?? null} onEdit={(id) => (id ? open("pages", id) : goBack())} />}
          {draft.step === "review" && <ReviewStep {...props} issues={issues} onGoTo={goTo} />}
        </StepLayout>
      </div>

      <Sheet
        open={pendingLeave !== null}
        onClose={() => setPendingLeave(null)}
        title={t("creator.unsaved.title")}
        description={t("creator.unsaved.description")}
        closeLabel={t("action.close")}
        footer={
          <>
            <Button variant="secondary" className="flex-1" onClick={discardAndLeave}>
              {t("creator.unsaved.discard")}
            </Button>
            <Button className="flex-1" onClick={saveAndLeave}>
              {t("action.save")}
            </Button>
          </>
        }
      />
    </div>
  );
};