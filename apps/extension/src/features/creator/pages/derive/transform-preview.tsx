import { RiArrowDownLine, RiCheckLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { Input } from "@/ui/input";

export const TransformPreview = ({ sample, result, onSampleChange }: {
  sample: string;
  result: string | undefined;
  onSampleChange: (value: string) => void;
}) => {
  const { t } = useI18n();

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex flex-col gap-1.5 px-3 py-2.5">
        <label htmlFor="derive-sample" className="text-label-sm text-muted">
          {t("creator.derive.sample")}
        </label>
        <Input
          id="derive-sample"
          value={sample}
          placeholder={t("creator.derive.samplePlaceholder")}
          onChange={(event) => onSampleChange(event.target.value)}
          className="h-8"
        />
      </div>
      <div className="flex items-start gap-2 border-t border-line bg-hover/60 px-3 py-2.5" aria-live="polite">
        <RiArrowDownLine className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-label-sm text-muted">{t("creator.derive.result")}</span>
          <span className={result ? "text-body-sm font-medium break-words text-ink" : "text-body-sm text-muted"}>{result ?? t("creator.derive.empty")}</span>
        </div>
      </div>
    </div>
  );
};

export const ResultChip = ({ result }: {
  result: string | undefined;
}) => {
  const { t } = useI18n();

  return (
    <p className="flex items-center gap-1.5 self-start rounded-full bg-success-soft px-2.5 py-1 text-label-md text-ink">
      <RiCheckLine className="size-3.5 shrink-0 text-success" aria-hidden />
      <span className="truncate">{result ?? t("creator.derive.empty")}</span>
    </p>
  );
};