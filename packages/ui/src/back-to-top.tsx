"use client";

import { RiArrowUpLine } from "@remixicon/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "./utils";

export const BackToTopButton = ({ className }: {
  className?: string;
}) => {
  const t = useTranslations("footer");
  const fillRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const scrollY = window.scrollY;
      const progress = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;

      progressRef.current = progress;

      if (fillRef.current) {
        fillRef.current.style.transform = `scaleY(${progress})`;
      }

      setVisible(scrollY > 180);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  if (!visible) return null;

  const scrollToTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: reduce ? "auto" : "smooth"
    });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label={t("back-to-top")}
      className={cn(
        "relative flex size-11 cursor-pointer items-center justify-center overflow-hidden text-foreground transition-colors hover:bg-muted sm:size-12",
        className
      )}
    >
      <span
        ref={(node) => {
          fillRef.current = node;

          if (node) {
            node.style.transform = `scaleY(${progressRef.current})`;
          }
        }}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-full origin-bottom bg-accent/20"
      />
      <RiArrowUpLine className="relative size-4" />
    </button>
  );
};

export const BackToTop = () => (
  <BackToTopButton className="fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-50 rounded-[10px] border border-border bg-background/50 shadow-lg backdrop-blur-xl sm:right-8 sm:bottom-8" />
);