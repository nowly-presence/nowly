import { createContext, useContext, type ReactNode } from "react";
import { RiArrowLeftLine, RiCloseLine } from "@remixicon/react";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { useNav, type Tab } from "@/hooks/navigation-provider";
import { cn } from "@/ui/cn";

export const SheetContext = createContext(false);

const PARENT_LABELS: Partial<Record<Tab, MessageKey>> = {
  activity: "nav.activity",
  store: "nav.library",
  announcements: "nav.announcements",
  creator: "nav.creator",
  settings: "nav.settings"
};

export const ScreenTitle = ({ title, badge, subtitle, action, children }: {
  title: string;
  badge?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) => (
  <div className="flex flex-col gap-1 px-1">
    <h1 className="flex flex-wrap items-center gap-x-2.5 text-headline-md font-medium tracking-[-0.5px] text-ink">
      {title}
      {badge}
    </h1>
    {subtitle && <p className="text-body-sm text-muted">{subtitle}</p>}
    {action && <div className="mt-2 flex">{action}</div>}
    {children && <div className="mt-3">{children}</div>}
  </div>
);

export const BackHeader = ({ title, onBack, action }: {
  title?: string;
  onBack: () => void;
  action?: ReactNode;
}) => {
  const sheet = useContext(SheetContext);
  const { t } = useI18n();
  const { tab, stack } = useNav();
  const parent = stack.length > 1 ? undefined : PARENT_LABELS[tab];
  const backLabel = parent ? t(parent) : t("action.back");

  if (sheet) {
    return (
      <header className="sticky top-0 z-20 bg-canvas">
        <div data-sheet-grab className="mx-auto flex h-11 w-full max-w-xl touch-none items-center gap-2 px-2">
          {title && <span className="min-w-0 flex-1 truncate pl-2 text-label-lg font-medium text-muted">{title}</span>}
          <span className="flex-1" />
          {action}
          <button
            type="button"
            aria-label={t("action.close")}
            onClick={onBack}
            className="flex size-9 items-center justify-center rounded-md text-muted transition-colors hover:bg-hover hover:text-ink active:bg-press"
          >
            <RiCloseLine className="size-5" />
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-20 h-14 bg-bar backdrop-blur-md">
      <div className="relative mx-auto flex h-full w-full max-w-xl items-center gap-2 px-2">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-fit max-w-[45%] items-center gap-1.5 rounded-md pr-2.5 pl-1.5 text-label-lg font-medium text-ink transition-colors hover:bg-hover active:bg-press"
        >
          <RiArrowLeftLine className="size-5 shrink-0" />
          <span className="truncate">{backLabel}</span>
        </button>
        {title && <span className="pointer-events-none absolute inset-x-28 truncate text-center text-label-lg font-medium text-muted">{title}</span>}
        <span className="flex-1" />
        {action}
      </div>
    </header>
  );
};

export const ScreenBody = ({ children, className, fill }: { children: ReactNode; className?: string; fill?: boolean }) => (
  <div
    className={cn(
      "mx-auto flex w-full max-w-xl animate-enter flex-col px-4 pt-6",
      fill ? "h-[calc(100%-3.5rem)] min-h-144 gap-3 pb-20" : "gap-6 pb-28",
      className
    )}
  >
    {children}
  </div>
);