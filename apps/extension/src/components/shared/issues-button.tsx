import { RiErrorWarningFill } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";

export const IssuesButton = ({ count, onClick }: {
  count: number;
  onClick: () => void;
}) => {
  const { t } = useI18n();
  const label = t("creator.review.toFix", { count });

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-danger/20 bg-danger/5 px-2.5 text-label-md font-medium text-danger transition-colors hover:bg-danger/10"
    >
      <RiErrorWarningFill className="size-4" aria-hidden />
      {count}
    </button>
  );
};