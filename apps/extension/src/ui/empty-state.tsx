import { type ReactNode } from "react";
import { cn } from "@/ui/cn";

export const EmptyState = ({ icon, title, description, action, decoration, className }: {
  icon?: ReactNode;
  title?: string;
  description?: string;
  action?: ReactNode;
  decoration?: ReactNode;
  className?: string;
}) => (
  <div className={cn("relative flex flex-col items-center gap-3 px-6 py-8 text-center", className)}>
    {decoration}
    {icon && <span className="flex size-10 items-center justify-center rounded-md bg-hover text-muted">{icon}</span>}
    {(title || description) && (
      <div className="flex flex-col gap-1">
        {title && <p className="text-body-lg font-medium text-ink">{title}</p>}
        {description && <p className="mx-auto max-w-80 text-body-sm text-muted text-balance">{description}</p>}
      </div>
    )}
    {action}
  </div>
);