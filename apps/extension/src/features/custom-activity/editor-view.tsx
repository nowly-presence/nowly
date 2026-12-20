import { IssuesButton } from "@/components/shared/issues-button";
import { CustomActivityIssuesSheet } from "@/features/custom-activity/issues-sheet";
import { RiErrorWarningFill } from "@remixicon/react";
import { StepListSheet } from "@/components/shared/step-list-sheet";
import { StepWizard } from "@/components/shared/step-wizard";
import { CustomActivityButtonsSection } from "@/features/custom-activity/buttons-section";
import { CustomActivityDetectionSection } from "@/features/custom-activity/detection-section";
import { CustomActivityDiscordSection } from "@/features/custom-activity/discord-section";
import { CustomActivityImagesSection } from "@/features/custom-activity/images-section";
import { CustomActivityReviewStep } from "@/features/custom-activity/review-step";
import { CUSTOM_STEP_META, CUSTOM_STEPS, stepErrorCount, stepsWithErrors, type CustomStep } from "@/features/custom-activity/steps";
import { draftFromTemplate, isCustomActivityTemplateId } from "@/features/custom-activity/templates";
import { CustomActivityTextSection } from "@/features/custom-activity/text-section";
import { CustomActivityTimeSection } from "@/features/custom-activity/time-section";
import { useCustomActivityActions } from "@/features/custom-activity/use-actions";
import { useCustomActivityEditorLock } from "@/features/custom-activity/use-editor-lock";
import { useCustomActivityShare } from "@/features/custom-activity/use-share";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { CUSTOM_TEXT_MAX_LENGTH, emptyCustomActivityDraft, validateCustomActivity } from "@/shared/custom-activity";
import type { CreatorSeed } from "@/shared/creator/creator-seed";
import type { CustomActivityDraft } from "@/shared/types";
import { Button } from "@/ui/button";
import { useMemo, useState } from "react";

export const CustomActivityEditorView = ({ id, template, seed }: {
  id: string | null;
  template?: string;
  seed?: CreatorSeed;
}) => {
  const { state } = useExtensionState();
  const { t } = useI18n();
  const { pop } = useNav();
  const actions = useCustomActivityActions();
  const share = useCustomActivityShare(pop);
  const existing = id ? state.customActivities.items.find((item) => item.id === id) : undefined;
  const duplicateSource = template?.startsWith("duplicate:")
    ? state.customActivities.items.find((item) => item.id === template.slice("duplicate:".length))
    : undefined;
  const editorReady = useCustomActivityEditorLock(id);
  const [baseUpdatedAt] = useState(existing?.updatedAt);
  const [draft, setDraft] = useState<CustomActivityDraft>(
    () =>
      existing ??
      (duplicateSource
        ? (({ id: _id, createdAt: _createdAt, updatedAt: _updatedAt, provenance: _provenance, ...activity }) => activity)(duplicateSource)
        : isCustomActivityTemplateId(template)
          ? draftFromTemplate(template, t)
          : seed
            ? { ...emptyCustomActivityDraft(), name: seed.name.slice(0, CUSTOM_TEXT_MAX_LENGTH), detectionUrl: seed.host }
            : emptyCustomActivityDraft())
  );
  const [showErrors, setShowErrors] = useState(false);
  const [issuesOpen, setIssuesOpen] = useState(false);
  const [step, setStep] = useState<CustomStep>("text");
  const errors = useMemo(() => validateCustomActivity(draft), [draft]);
  const visibleErrors = showErrors ? errors : {};
  const active = Boolean(draft.id) && state.customActivities.activeId === draft.id;
  const detectedHost = draft.id && state.detection?.activityId === draft.id ? state.detection.host : undefined;

  const patch = (partial: Partial<CustomActivityDraft>) => setDraft((current) => ({ ...current, ...partial }));
  const failing = useMemo(() => stepsWithErrors(errors), [errors]);
  const index = CUSTOM_STEPS.indexOf(step);
  const meta = CUSTOM_STEP_META[step];
  const last = step === "review";

  const save = async () => {
    const [firstFailing] = CUSTOM_STEPS.filter((value) => failing.has(value));

    if (firstFailing) {
      setShowErrors(true);
      setStep(firstFailing);
      return;
    }

    if (!editorReady) return;

    const saved = await actions.save(draft, baseUpdatedAt);
    if (saved) pop();
  };

  const next = () => {
    if (failing.has(step)) {
      setShowErrors(true);
      setIssuesOpen(true);
      return;
    }

    setStep(CUSTOM_STEPS[Math.min(CUSTOM_STEPS.length - 1, index + 1)]);
  };

  const remove = async () => {
    if (!existing) return false;

    const removed = await actions.remove(existing);

    if (removed) pop();

    return removed;
  };

  const common = {
    draft,
    patch,
    errors: visibleErrors
  };

  const stepItems = CUSTOM_STEPS.map((value) => ({
    value,
    title: t(CUSTOM_STEP_META[value].title),
    status: failing.has(value) ? <RiErrorWarningFill className="size-3.5 shrink-0 text-danger" /> : undefined
  }));

  return (
    <StepWizard
      stepKey={step}
      onBack={pop}
      issues={
        showErrors &&
        failing.has(step) && (
          <>
            <IssuesButton count={stepErrorCount(errors, step)} onClick={() => setIssuesOpen(true)} />
            <CustomActivityIssuesSheet open={issuesOpen} onClose={() => setIssuesOpen(false)} step={step} errors={errors} />
          </>
        )
      }
      stepSheet={<StepListSheet steps={stepItems} current={step} onGoToStep={setStep} />}
      icon={meta.icon}
      title={t(meta.title)}
      description={t(meta.description)}
      footer={
        <>
          <div className="flex gap-2">
            {!last && existing && (
              <Button variant="secondary" className="flex-1" disabled={!editorReady} loading={actions.pending === "save"} onClick={() => void save()}>
                {t("action.save")}
              </Button>
            )}
            {last ? (
              <Button className="flex-1" disabled={!editorReady} loading={actions.pending === "save"} onClick={() => void save()}>
                {t("action.save")}
              </Button>
            ) : (
              <Button className="flex-1" onClick={next}>
                {t("creator.nextStep")}
              </Button>
            )}
          </div>
        </>
      }
    >
      <fieldset disabled={!editorReady} className="flex flex-col gap-3">
        {step === "text" && <CustomActivityTextSection {...common} />}
        {step === "images" && <CustomActivityImagesSection {...common} upload={actions.upload} uploading={actions.pending === "upload"} />}
        {step === "time" && <CustomActivityTimeSection {...common} />}
        {step === "buttons" && <CustomActivityButtonsSection {...common} />}
        {step === "detection" && (
          <>
            <CustomActivityDetectionSection {...common} detectedHost={detectedHost} />
            <CustomActivityDiscordSection {...common} />
          </>
        )}
        {last && (
          <CustomActivityReviewStep
            draft={draft}
            errors={errors}
            onGoTo={setStep}
            existing={existing}
            active={active}
            detectedHost={detectedHost}
            pending={actions.pending}
            onActive={(activityId) => void actions.setActive(activityId)}
            onRemove={remove}
            share={share}
          />
        )}
      </fieldset>
    </StepWizard>
  );
};