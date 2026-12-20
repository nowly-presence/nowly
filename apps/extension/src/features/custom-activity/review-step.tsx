import { useState } from "react";
import { RiCheckboxBlankCircleLine, RiCheckboxCircleFill, RiDeleteBinLine, RiDownload2Line, RiErrorWarningFill } from "@remixicon/react";
import { CustomActivityDeleteSheet } from "@/features/custom-activity/delete-sheet";
import { CustomActivityPublication } from "@/features/custom-activity/publication";
import { CUSTOM_STEP_META, CUSTOM_STEPS, stepErrorCount, stepState, type CustomStep } from "@/features/custom-activity/steps";
import type { useCustomActivityShare } from "@/features/custom-activity/use-share";
import { useI18n } from "@/hooks/i18n-provider";
import type { CustomActivity, CustomActivityDraft } from "@/shared/types";
import type { CustomActivityErrors } from "@/shared/custom-activity";
import { Group } from "@/ui/card";
import { IconTile } from "@/ui/icon-tile";
import { Row, SwitchRow } from "@/ui/row";
import { Section } from "@/ui/section";

export const CustomActivityReviewStep = ({ draft, errors, existing, active, detectedHost, pending, onGoTo, onActive, onRemove, share }: {
  draft: CustomActivityDraft;
  errors: CustomActivityErrors;
  existing: CustomActivity | undefined;
  active: boolean;
  detectedHost: string | undefined;
  pending: "delete" | "save" | "upload" | null;
  onGoTo: (step: CustomStep) => void;
  onActive: (id: string | null) => void;
  onRemove: () => Promise<boolean>;
  share: ReturnType<typeof useCustomActivityShare>;
}) => {
  const { t } = useI18n();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePreparing, setDeletePreparing] = useState(false);
  const steps = CUSTOM_STEPS.filter((step) => step !== "review");

  return (
    <div className="flex flex-col gap-6">
      <Section title={t("creator.review.summary")}>
        <Group unclipped>
          {steps.map((step, index) => {
            const state = stepState(draft, errors, step);

            return (
              <Row
                key={step}
                className={index === 0 ? "rounded-t-[inherit]" : undefined}
                leading={
                  <span className="flex size-8 items-center justify-center rounded-md bg-hover text-muted [&>svg]:size-4">{CUSTOM_STEP_META[step].icon}</span>
                }
                title={t(CUSTOM_STEP_META[step].title)}
                description={
                  state === "toFix" ? (
                    <span className="flex items-center gap-1 text-danger">
                      <RiErrorWarningFill className="size-3.5" />
                      {t("creator.review.toFix", { count: stepErrorCount(errors, step) })}
                    </span>
                  ) : state === "empty" ? (
                    <span className="flex items-center gap-1 text-muted">
                      <RiCheckboxBlankCircleLine className="size-3.5" />
                      {t("creator.review.noOptions")}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-success">
                      <RiCheckboxCircleFill className="size-3.5" />
                      {t("creator.review.complete")}
                    </span>
                  )
                }
                trailing={<span className="text-label-md font-medium text-primary">{t("creator.review.edit")}</span>}
                onClick={() => onGoTo(step)}
              />
            );
          })}
          {existing && (
            <SwitchRow
              title={t("custom.list.showOnDiscord")}
              description={
                detectedHost ? t("custom.detection.runningHint", { host: detectedHost }) : active ? t("custom.list.activeHint") : t("custom.list.inactiveHint")
              }
              checked={active || Boolean(detectedHost)}
              label={t("custom.list.showOnDiscord")}
              onChange={(checked) => onActive(checked ? existing.id : null)}
            />
          )}
        </Group>
      </Section>

      {existing && (
        <Group>
          <Row
            leading={<IconTile icon={<RiDownload2Line className="size-[18px] text-muted" />} />}
            title={t("custom.export")}
            onClick={() => void share.exportActivity(existing)}
            chevron
          />
          <CustomActivityPublication id={existing.id} />
          <Row
            leading={<IconTile icon={<RiDeleteBinLine className="size-[18px] text-danger" />} />}
            title={<span className="text-danger">{t("action.delete")}</span>}
            onClick={() => {
              setDeletePreparing(true);
              setDeleteOpen(true);
            }}
            chevron
          />
        </Group>
      )}

      {existing && deleteOpen && (
        <CustomActivityDeleteSheet
          id={existing.id}
          name={existing.name}
          pending={pending === "delete" || deletePreparing}
          onClose={() => setDeleteOpen(false)}
          onConfirm={async () => {
            const removed = await onRemove();

            if (removed) setDeleteOpen(false);

            return removed;
          }}
          onPreparingChange={setDeletePreparing}
        />
      )}
    </div>
  );
};