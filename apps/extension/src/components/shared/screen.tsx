import type { ReactNode } from "react";
import { RiArrowLeftLine } from "@remixicon/react";
import { cn } from "@/ui/cn";

export const ScreenTitle = ({ title, badge, subtitle, action, children }: {
  title: string;
  badge?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) => (
  <div data-cosmetic="card" className="relative rounded-lg">
    <div className="relative flex flex-col gap-1 rounded-lg bg-linear-to-b from-surface to-transparent px-3.5 py-3 before:pointer-events-none before:absolute before:inset-0 before:rounded-lg before:bg-linear-to-t before:from-line before:to-transparent before:p-px before:[mask-image:linear-gradient(#000,#000),linear-gradient(#000,#000)] before:[mask-clip:content-box,border-box] before:[mask-composite:exclude] before:content-['']">
      <h1 className="flex flex-wrap items-center gap-x-2.5 text-headline-sm font-medium tracking-[-0.3px] text-ink">
        {title}
        {badge}
      </h1>
      {subtitle && <p className="text-body-sm text-muted">{subtitle}</p>}
      {action && <div className="mt-2 flex">{action}</div>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  </div>
);

export const BackHeader = ({ title, onBack, backLabel, action }: { title?: string; onBack: () => void; backLabel: string; action?: ReactNode }) => (
  <header className="sticky top-0 z-20 h-14 bg-bar backdrop-blur-md">
    <div className="mx-auto flex h-full w-full max-w-xl items-center gap-2 px-2">
      <button
        type="button"
        onClick={onBack}
        className="flex h-9 w-fit items-center gap-1.5 rounded-md pr-2.5 pl-1.5 text-label-lg font-medium text-ink transition-colors hover:bg-hover active:bg-press"
      >
        <RiArrowLeftLine className="size-5" />
        {backLabel}
      </button>
      {title && <span className="min-w-0 flex-1 truncate text-label-lg font-medium text-muted">{title}</span>}
      <span className="flex-1" />
      {action}
    </div>
  </header>
);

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