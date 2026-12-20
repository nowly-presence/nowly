import { RiCloseLine } from "@remixicon/react";
import type { ReactNode } from "react";
import { brandLockup } from "@/shared/brand";
import { cn } from "@/ui/cn";

export type RecapHue = "teal" | "red" | "violet" | "amber";

const HUES: Record<RecapHue, string> = {
  teal: "var(--recap-teal)",
  red: "var(--recap-red)",
  violet: "var(--recap-violet)",
  amber: "var(--recap-amber)"
};

export const RECAP_STEPS = 5;

type RecapSlideProps = {
  step?: number;
  hue?: RecapHue;
  closeLabel: string;
  onClose: () => void;
  footer: ReactNode;
  children: ReactNode;
};

export const RecapSlide = ({ step, hue = "teal", closeLabel, onClose, footer, children }: RecapSlideProps) => (
  <div className="scroll-thin h-full overflow-y-auto bg-(--recap-bg) text-(--recap-ink)">
    <div
      className="mx-auto flex min-h-full w-full max-w-xl flex-col px-7 pt-5 pb-7"
      style={{ backgroundImage: `linear-gradient(160deg, ${HUES[hue]}, var(--recap-bg) 62%)` }}
    >
      {step !== undefined && (
        <div aria-hidden className="mb-4 flex gap-1.5">
          {Array.from({ length: RECAP_STEPS }, (_, index) => (
            <i key={index} className={cn("h-[3px] flex-1 rounded-full", index < step ? "bg-(--recap-ink)" : "bg-(--recap-tile)")} />
          ))}
        </div>
      )}
      <div className="flex items-center gap-3">
        <img src={brandLockup("white")} alt="Nowly" className="-ml-[3px] h-[34px] w-auto" draggable={false} />
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="-mr-2 ml-auto flex size-9 items-center justify-center rounded-md text-(--recap-muted) hover:bg-(--recap-card) hover:text-(--recap-ink)"
        >
          <RiCloseLine className="size-5" />
        </button>
      </div>
      {children}
      <div className="mt-auto flex flex-col gap-3 pt-8">{footer}</div>
    </div>
  </div>
);

export const RecapButton = ({ onClick, quiet, disabled, children }: { onClick: () => void; quiet?: boolean; disabled?: boolean; children: ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "w-full rounded-full py-3.5 text-[16px] font-bold hover:opacity-90 disabled:opacity-45",
      quiet ? "bg-(--recap-tile) text-(--recap-ink)" : "bg-(--recap-ink) text-(--recap-bg)"
    )}
  >
    {children}
  </button>
);

export const RecapKicker = ({ children }: { children: ReactNode }) => <p className="mt-9 text-[19px] text-(--recap-muted)">{children}</p>;