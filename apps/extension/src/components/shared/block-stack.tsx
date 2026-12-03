import { Fragment, type ReactNode } from "react";
import { RiCloseLine } from "@remixicon/react";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Select, type SelectOption } from "@/ui/select";

export type BlockTone = "primary" | "warning" | "success" | "neutral";

export const BLOCK_TONES: Record<
  BlockTone,
  {
    block: string;
    veil: string;
    dot: string;
  }
> = {
  primary: {
    block: "bg-primary-soft",
    veil: "before:bg-primary-soft after:bg-primary-soft",
    dot: "bg-primary"
  },
  warning: {
    block: "bg-announcement-warning-medium-soft",
    veil: "before:bg-announcement-warning-medium-soft after:bg-announcement-warning-medium-soft",
    dot: "bg-ink/45"
  },
  success: {
    block: "bg-success-soft",
    veil: "before:bg-success-soft after:bg-success-soft",
    dot: "bg-success"
  },
  neutral: {
    block: "bg-hover",
    veil: "before:bg-hover after:bg-hover",
    dot: "bg-muted"
  }
};

const SLOT_TOKEN = /(\{[a-zA-Z]+\})/;
const SLOT_NAME = /^\{([a-zA-Z]+)\}$/;
const MIN_SLOT_CHARS = 2;
const SLOT_PADDING_CHARS = 2;

const slotBase = "h-7 rounded-full border bg-surface px-2.5 text-label-md text-ink outline-none transition-colors duration-150";

export const BlockSentence = ({ template, slots }: { template: string; slots: Record<string, ReactNode> }) => (
  <span className="flex min-h-7 flex-wrap items-center gap-x-1.5 gap-y-1.5 text-label-lg text-ink">
    {template.split(SLOT_TOKEN).map((part, index) => {
      const name = SLOT_NAME.exec(part)?.[1];

      if (name && name in slots) return (
        <Fragment key={index}>
          {slots[name]}
        </Fragment>
      );

      return part.trim() ? <span key={index}>{part.trim()}</span> : null;
    })}
  </span>
);

export const BlockInput = ({ value, onChange, label, placeholder, invalid = false, numeric = false, maxLength }: {
  value: string | number;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  invalid?: boolean;
  numeric?: boolean;
  maxLength?: number;
}) => {
  const text = String(value);
  const chars = Math.max(text.length, placeholder?.length ?? 0, MIN_SLOT_CHARS) + SLOT_PADDING_CHARS;

  return (
    <input
      type={numeric ? "number" : "text"}
      value={text}
      placeholder={placeholder}
      maxLength={maxLength}
      aria-label={label}
      aria-invalid={invalid || undefined}
      onChange={(event) => onChange(event.target.value)}
      style={{ width: `${chars}ch` }}
      className={cn(
        slotBase,
        "max-w-full min-w-12 text-center whitespace-pre placeholder:text-muted/70 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
        invalid ? "border-danger bg-danger-soft" : "border-line hover:border-line-strong focus:border-primary"
      )}
    />
  );
};

export const BlockStatic = ({ children }: { children: ReactNode }) => (
  <span className={cn(slotBase, "inline-flex items-center border-line whitespace-pre")}>{children}</span>
);

export const BlockSelect = ({ value, options, onChange, label }: {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  label: string;
}) => (
  <span className="inline-flex">
    <Select value={value} options={options} onChange={onChange} aria-label={label} className="h-7 w-auto rounded-full pr-1.5 pl-2.5 text-label-md" />
  </span>
);

export const HatBlock = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="flex items-center gap-2 rounded-t-2xl rounded-b-lg border border-line bg-surface px-3 py-2.5">
    <span className="min-w-0 flex-1">{children}</span>
    {action}
  </div>
);

export const blockRowClass = (tone: BlockTone, invalid: boolean): string =>
  cn(
    BLOCK_TONES[tone].veil,
    "isolate bg-surface before:absolute before:inset-0 before:-z-10 before:rounded-lg after:absolute after:-bottom-1 after:left-6 after:h-1 after:w-4 after:rounded-b-sm last:after:hidden",
    invalid && "ring-1 ring-danger/40"
  );

export const StepBlock = ({ tone, children, error, onRemove, removeLabel }: {
  tone: BlockTone;
  children: ReactNode;
  error?: string;
  onRemove?: () => void;
  removeLabel: string;
}) => (
  <>
    <span className={cn("mt-[10px] size-2 shrink-0 rounded-full", BLOCK_TONES[tone].dot)} aria-hidden />
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      {children}
      {error && <p className="text-label-sm text-danger">{error}</p>}
    </div>
    {onRemove && (
      <Button variant="ghost" size="icon-sm" className="h-7 w-6 shrink-0 hover:text-danger" aria-label={removeLabel} onClick={onRemove}>
        <RiCloseLine className="size-3.5" />
      </Button>
    )}
  </>
);

export const BlockStack = ({ hat, children }: { hat: ReactNode; children: ReactNode }) => (
  <div className="flex flex-col gap-1">
    {hat}
    {children}
  </div>
);