import type { ReactNode } from "react";
import { cn } from "@/ui/cn";
import { EmptyState } from "@/ui/empty-state";

type FrameProps = {
  title: string;
  leading?: ReactNode;
  description?: string;
  action?: ReactNode;
  footer?: ReactNode;
  padded?: boolean;
  empty?: boolean;
  className?: string;
  children?: ReactNode;
};

export const Frame = ({ title, leading, description, action, footer, padded = true, empty = false, className, children }: FrameProps) => (
  <section className={cn("@container flex flex-col gap-1 rounded-lg border border-line bg-hover p-1", className)}>
    {!empty && (
      <div className={cn("flex items-center justify-between gap-3 px-3 pt-2", children || footer ? "pb-1.5" : "pb-2")}>
        {leading}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="text-label-lg font-medium text-ink">{title}</h3>
          {description && <p className="text-label-md text-muted">{description}</p>}
        </div>
        {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
      </div>
    )}
    {(empty || children) && (
      <div className={cn("rounded-md border border-line bg-surface", padded ? "flex flex-col gap-4 p-4" : "divide-y divide-line overflow-hidden")}>
        {empty && (
          <EmptyState className="py-6" title={title} description={description} action={action && <div className="flex items-center gap-2">{action}</div>} />
        )}
        {children}
      </div>
    )}
    {footer && <div className="flex items-center justify-between gap-3 px-3 py-1.5">{footer}</div>}
  </section>
);