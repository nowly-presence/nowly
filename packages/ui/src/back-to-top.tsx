"use client";

import { RiArrowUpLine } from "@remixicon/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "./utils";

export const BackToTop = () => {
  const t = useTranslations("footer");
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const scrollY = window.scrollY;
      setProgress(max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0);
      setVisible(scrollY > 180);
    };
    const schedule = () => {
      if (frame) return;

      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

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
      aria-hidden={!visible}
      tabIndex={visible ? undefined : -1}
      className={cn(
        "fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-50 flex size-11 cursor-pointer items-center justify-center overflow-hidden rounded-[10px] border border-border bg-background text-foreground shadow-lg transition-[opacity,transform,background-color] duration-200 hover:bg-muted motion-reduce:transition-none sm:right-8 sm:bottom-8 sm:size-12",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 bg-accent/20 transition-[height] duration-150 ease-out motion-reduce:transition-none"
        style={{ height: `${progress * 100}%` }}
      />
      <RiArrowUpLine className="relative size-4" />
    </button>
  );
};