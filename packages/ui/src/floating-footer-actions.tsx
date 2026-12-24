"use client";

import { useEffect, useState } from "react";
import { BackToTopButton } from "./back-to-top";
import { LocaleSelector } from "./locale-selector";
import { ThemeToggle } from "./theme-toggle";

export const FloatingFooterActions = ({ footerId }: {
  footerId: string;
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const footer = document.getElementById(footerId);

    if (!footer) return;

    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry?.isIntersecting);
    });

    observer.observe(footer);

    return () => observer.disconnect();
  }, [footerId]);

  return (
    <div className="fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-50 flex flex-col overflow-hidden rounded-[10px] border border-border bg-background/50 shadow-lg backdrop-blur-xl [&:empty]:hidden sm:right-8 sm:bottom-8">
      {visible ? (
        <>
          <LocaleSelector
            compact
            className="size-11 rounded-none border-0 bg-transparent shadow-none hover:bg-muted dark:bg-transparent dark:hover:bg-muted sm:size-12"
          />
          <ThemeToggle className="relative size-11 rounded-none border-0 bg-transparent shadow-none before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-border hover:bg-muted sm:size-12" />
        </>
      ) : null}
      <BackToTopButton
        className={visible ? "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-border" : undefined}
      />
    </div>
  );
};