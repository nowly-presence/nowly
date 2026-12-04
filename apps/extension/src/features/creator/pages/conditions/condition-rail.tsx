import type { ReactNode } from "react";
import { cn } from "@/ui/cn";

type RailTone = "if" | "then" | "else";

const NODE_TONES: Record<RailTone, string> = {
  if: "border-primary",
  then: "border-success",
  else: "border-line-strong"
};

export const Rail = ({ children }: { children: ReactNode }) => (
  <div className="relative flex flex-col gap-6 before:absolute before:top-2 before:bottom-2 before:left-[6px] before:w-0.5 before:rounded-full before:bg-line">
    {children}
  </div>
);

export const RailStep = ({ tone, children }: { tone: RailTone; children: ReactNode }) => (
  <div className="relative flex flex-col gap-3 pl-7">
    <span aria-hidden className={cn("absolute top-[3px] left-0 size-3.5 rounded-full border-2 bg-surface", NODE_TONES[tone])} />
    {children}
  </div>
);