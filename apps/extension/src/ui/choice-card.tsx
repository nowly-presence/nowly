import type { ReactNode } from "react";
import { cn } from "@/ui/cn";

export const ChoiceCard = ({ selected, onSelect, icon, title, description }: {
  selected?: boolean;
  onSelect: () => void;
  icon?: ReactNode;
  title: ReactNode;
  description: string;
}) => (
  <button
    type="button"
    role={selected === undefined ? undefined : "radio"}
    aria-checked={selected}
    onClick={onSelect}
    className={cn(
      "flex w-full gap-3 rounded-lg border bg-surface p-4 text-left transition-colors",
      icon && selected === undefined ? "items-center" : "items-start",
      selected ? "border-primary" : "border-line hover:border-line-strong"
    )}
  >
    {icon && (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center",
          selected === undefined ? "size-9 rounded-lg" : "mt-0.5 size-8 rounded-md",
          selected ? "bg-primary-soft text-primary" : "bg-hover text-muted"
        )}
      >
        {icon}
      </span>
    )}
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-label-lg font-medium">{title}</span>
      <span className="text-label-md text-muted">{description}</span>
    </span>
    {selected !== undefined && (
      <span className={cn("mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border", selected ? "border-primary" : "border-line-strong")}>
        {selected && <span className="size-2 rounded-full bg-primary" />}
      </span>
    )}
  </button>
);