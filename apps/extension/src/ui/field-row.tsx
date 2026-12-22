import type { ReactNode } from "react";
import { cn } from "@/ui/cn";

type FieldRowProps = {
  title: ReactNode;
  description?: ReactNode;
  note?: ReactNode;
  leading?: ReactNode;
  children: ReactNode;
  layout?: "inline" | "stacked";
  spacing?: "tight" | "relaxed";
  controlClassName?: string;
};

export const FieldRow = ({ title, description, note, leading, children, layout = "inline", spacing = "tight", controlClassName }: FieldRowProps) => (
  <div className="px-4 py-3">
    <div className={cn("flex gap-3", layout === "inline" ? "items-center" : "items-start")}>
      {leading && <span className={cn("flex shrink-0", layout === "stacked" && "mt-0.5")}>{leading}</span>}
      <div className={cn("flex min-w-0 flex-1 flex-col", layout === "stacked" && (spacing === "tight" ? "gap-2" : "gap-3"))}>
        <div className={cn("flex", layout === "inline" ? "items-center justify-between gap-3" : "flex-col")}>
          <div className="flex min-w-0 flex-col">
            <span className="text-label-lg font-medium">{title}</span>
            {description && <span className="text-label-md text-muted">{description}</span>}
          </div>
          {layout === "inline" && <div className={cn("shrink-0", controlClassName)}>{children}</div>}
        </div>
        {layout === "stacked" && <div className={controlClassName}>{children}</div>}
      </div>
    </div>
    {note && <p className="mt-2.5 text-label-sm text-muted italic">{note}</p>}
  </div>
);