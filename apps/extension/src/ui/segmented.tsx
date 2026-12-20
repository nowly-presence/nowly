import type { ReactNode } from "react";
import { cn } from "@/ui/cn";

type Size = "md" | "sm";

const sizes: Record<Size, string> = {
  md: "h-7 text-label-md",
  sm: "h-5 text-label-sm"
};

const iconPadding: Record<Size, string> = {
  md: "px-2.5",
  sm: "px-1.5"
};

type SegmentedProps<T extends string> = {
  value: T;
  options: {
    value: T;
    label: string;
    icon?: ReactNode;
  }[];
  onChange: (value: T) => void;
  label: string;
  disabled?: boolean;
  size?: Size;
  className?: string;
};

export const Segmented = <T extends string>({ value, options, onChange, label, disabled, size = "md", className }: SegmentedProps<T>) => (
  <div role="radiogroup" aria-label={label} className={cn("flex rounded-md border border-line bg-canvas p-0.5", className)}>
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          disabled={disabled}
          aria-checked={active}
          aria-label={option.icon ? option.label : undefined}
          title={option.icon ? option.label : undefined}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex-1 rounded-[8px] font-medium whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
            sizes[size],
            option.icon ? cn("flex items-center justify-center", iconPadding[size]) : "px-2",
            active ? "bg-surface text-ink shadow-[0_0_0_1px_var(--muted-border)]" : "text-muted hover:text-ink"
          )}
        >
          {option.icon ?? option.label}
        </button>
      );
    })}
  </div>
);