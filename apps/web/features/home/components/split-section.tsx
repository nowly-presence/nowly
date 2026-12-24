import { homeSectionAltClass } from "@/features/home/components/section-heading";
import { cn } from "@nowly/ui/utils";
import type { ReactNode } from "react";

type SplitSectionProps = {
  id?: string;
  tone?: "plain" | "alt";
  reverse?: boolean;
  overlay?: boolean;
  children: ReactNode;
  media: ReactNode;
  mediaClassName?: string;
  className?: string;
};

export const SplitSection = ({ id, tone = "plain", reverse = false, overlay = false, children, media, mediaClassName, className }: SplitSectionProps) => (
  <section
    id={id}
    className={cn("home-section-deferred relative overflow-hidden px-5 py-28 sm:px-10 sm:py-36", tone === "alt" && homeSectionAltClass, className)}
  >
    <div
      className={cn(
        "mx-auto grid w-full max-w-300 items-center gap-12 lg:gap-16",
        reverse ? "lg:grid-cols-[minmax(0,32rem)_minmax(0,28rem)] lg:justify-between" : "lg:grid-cols-[minmax(0,28rem)_minmax(0,32rem)] lg:justify-between"
      )}
    >
      <div className={cn("min-w-0", overlay && "relative z-10")}>{children}</div>
      <div
        className={cn(
          "min-w-0 w-full max-w-[32rem]",
          reverse && "lg:order-first",
          overlay && "pointer-events-none absolute inset-0 max-w-none",
          mediaClassName
        )}
      >
        {media}
      </div>
    </div>
  </section>
);

type SplitIntroProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
};

export const SplitIntro = ({ eyebrow, title, description, children }: SplitIntroProps) => (
  <div className="max-w-[28rem]">
    <p className="mb-3 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent">{eyebrow}</p>
    <h2 className="text-pretty text-[26px] font-normal leading-tight text-foreground sm:text-[2.15rem]">{title}</h2>
    <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">{description}</p>
    {children ? <div className="mt-8">{children}</div> : null}
  </div>
);