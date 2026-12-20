import type { ReactNode } from "react";
import { RiArrowLeftLine, RiCloseLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { Button } from "@/ui/button";
import { StepLayout } from "@/ui/step-layout";

export const StepWizard = ({ stepKey, onBack, stepSheet, onClose, issues, icon, title, description, footer, extra, children }: {
  stepKey: string;
  onBack: () => void;
  stepSheet: ReactNode;
  onClose?: () => void;
  issues?: ReactNode;
  icon?: ReactNode;
  title: ReactNode;
  description: string;
  footer: ReactNode;
  extra?: ReactNode;
  children?: ReactNode;
}) => {
  const { t } = useI18n();

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 bg-canvas/90 px-2 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-fit items-center gap-1.5 rounded-md pr-2.5 pl-1.5 text-label-lg font-medium text-ink hover:bg-hover"
        >
          <RiArrowLeftLine className="size-5" />
          {t("action.back")}
        </button>
        <div className="flex min-w-0 items-center gap-2">
          {issues}
          <div className="flex min-w-0 items-stretch rounded-md border border-line bg-surface">
            {stepSheet}
            {onClose && (
              <>
                <span aria-hidden className="w-px bg-line" />
                <Button variant="ghost" size="icon" className="rounded-l-none" aria-label={t("creator.later")} title={t("creator.later")} onClick={onClose}>
                  <RiCloseLine className="size-5" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <div key={stepKey} className="mx-auto flex w-full max-w-xl flex-1 animate-push flex-col px-4">
        <StepLayout icon={icon} title={title} description={description} footer={footer}>
          {children}
        </StepLayout>
      </div>
      {extra}
    </div>
  );
};