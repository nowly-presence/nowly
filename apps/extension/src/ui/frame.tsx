import { Children, type ReactNode } from "react";
import { cn } from "@/ui/cn";
import { EmptyState } from "@/ui/empty-state";
import { FrameDivider } from "@/ui/frame-divider";

type FrameProps = {
  title: string;
  leading?: ReactNode;
  badge?: ReactNode;
  description?: string;
  action?: ReactNode;
  footer?: ReactNode;
  footerPadded?: boolean;
  padded?: boolean;
  empty?: boolean;
  className?: string;
  children?: ReactNode;
};

const withDividers = (children: ReactNode) =>
  Children.toArray(children).flatMap((child, index) => (index === 0 ? [child] : [<FrameDivider key={`divider-${index}`} />, child]));

export const Frame =
  ({ title, leading, badge, description, action, footer, footerPadded = true, padded = true, empty = false, className, children }: FrameProps) => (
    <section className={cn("@container flex flex-col gap-1 rounded-lg border border-line bg-hover p-1", className)}>
      {!empty && (
        <div className={cn("flex items-center justify-between gap-3 px-3 pt-2", children || footer ? "pb-1.5" : "pb-2")}>
          {leading}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <h3 className="text-label-lg font-medium text-ink">{title}</h3>
              {badge}
            </div>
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
          {padded && !empty ? withDividers(children) : children}
        </div>
      )}
      {footer && <div className={footerPadded ? "flex items-center justify-between gap-3 px-3 py-1.5" : "flex flex-col"}>{footer}</div>}
    </section>
  );