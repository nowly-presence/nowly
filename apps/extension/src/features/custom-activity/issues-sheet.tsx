import { RiErrorWarningFill } from "@remixicon/react";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { FieldError } from "@/features/custom-activity/field-error";
import { stepOfField, type CustomStep } from "@/features/custom-activity/steps";
import type { CustomActivityErrors, CustomActivityField } from "@/shared/custom-activity";
import { Sheet } from "@/ui/sheet";

const FIELD_LABELS: Partial<Record<CustomActivityField, MessageKey>> = {
  name: "custom.field.name",
  details: "custom.field.details",
  state: "custom.field.state",
  largeText: "custom.field.largeImage",
  largeImage: "custom.field.largeImage",
  smallText: "custom.field.smallImage",
  smallImage: "custom.field.smallImage",
  detectionUrl: "custom.field.detection",
  countdown: "custom.field.timer"
};

export const CustomActivityIssuesSheet = ({ open, onClose, step, errors }: {
  open: boolean;
  onClose: () => void;
  step: CustomStep;
  errors: CustomActivityErrors;
}) => {
  const { t } = useI18n();
  const entries = (Object.entries(errors) as [CustomActivityField, NonNullable<CustomActivityErrors[CustomActivityField]>][]).filter(
    ([field]) => stepOfField(field) === step
  );

  const labelOf = (field: CustomActivityField): string => {
    const key = FIELD_LABELS[field];

    if (key) return t(key);

    const button = /^button(\d+)/.exec(field);

    return button ? t("custom.button.title", { index: Number(button[1]) + 1 }) : "";
  };

  return (
    <Sheet open={open} onClose={onClose} title={t("creator.review.toFix", { count: entries.length })} closeLabel={t("action.close")}>
      <ul className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">
        {entries.map(([field, error]) => (
          <li key={field} className="flex items-start gap-2.5 px-3 py-2.5">
            <RiErrorWarningFill className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              {labelOf(field) && <span className="text-label-md font-medium text-ink">{labelOf(field)}</span>}
              <FieldError error={error} />
            </span>
          </li>
        ))}
      </ul>
    </Sheet>
  );
};