import { RiShutDownLine } from "@remixicon/react";
import type { ReactNode } from "react";
import { cn } from "@/ui/cn";
import { Spinner } from "@/ui/button";

export type PowerState = "off" | "pending" | "on";

type PowerCardProps = {
  state: PowerState;
  onPower?: () => void;
  powerLabel?: string;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
};

const CARD: Record<PowerState, string> = {
  off: "border-line bg-hover",
  pending: "border-line bg-hover",
  on: "border-success/30 bg-success-soft"
};

const ORB: Record<PowerState, string> = {
  off: "bg-hover text-muted ring-line",
  pending: "bg-primary-soft text-primary ring-primary/30",
  on: "bg-success-soft text-success ring-success/40"
};

const BEZEL = "rounded-full border border-line bg-hover p-2 pb-3";
const PRESSED = "translate-y-1 group-hover:text-ink";
const PRESSABLE = "shadow-[0_4px_0_0] shadow-line group-hover:text-ink group-active:translate-y-1 group-active:shadow-[0_0_0_0]";

export const PowerCard = ({ state, onPower, powerLabel, footer, children, className }: PowerCardProps) => {
  const clickable = Boolean(onPower);
  const orb = (
    <span
      className={cn(
        "relative flex size-20 items-center justify-center rounded-full ring-1 transition-[color,background-color,box-shadow,translate] duration-150",
        ORB[state],
        clickable && (state === "off" ? PRESSABLE : PRESSED)
      )}
    >
      {state === "on" && <span className="animate-live absolute -inset-2 rounded-full ring-1 ring-success/20" aria-hidden />}
      {state === "pending" ? <Spinner className="size-8" /> : <RiShutDownLine className="size-8" />}
    </span>
  );

  return (
    <section className={cn("flex flex-col gap-1 rounded-lg border p-1 transition-colors duration-300", CARD[state], className)}>
      <div className="flex min-h-52 gap-1">
        <div className="flex w-[8.5rem] shrink-0 items-center justify-center rounded-md border border-line bg-surface p-5">
          {clickable ? (
            <button type="button" aria-label={powerLabel} title={powerLabel} onClick={onPower} className={cn("group", BEZEL)}>
              {orb}
            </button>
          ) : (
            <span className={BEZEL}>{orb}</span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 rounded-md border border-line bg-surface p-5">{children}</div>
      </div>
      {footer && <div className="px-3 py-1.5">{footer}</div>}
    </section>
  );
};