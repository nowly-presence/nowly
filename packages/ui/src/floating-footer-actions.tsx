"use client";

import { useEffect, useState } from "react";
import { LocaleSelector } from "./locale-selector";
import { ThemeToggle } from "./theme-toggle";

const BUTTON_CLASS = "size-11 border border-border bg-background shadow-lg hover:bg-muted sm:size-12";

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

  if (!visible) return null;

  return (
    <div className="fixed right-5 bottom-[calc(max(1.25rem,env(safe-area-inset-bottom))+3.25rem)] z-50 flex flex-col items-center gap-2 sm:right-8 sm:bottom-[calc(2rem+3.5rem)]">
      <LocaleSelector compact className={BUTTON_CLASS} />
      <ThemeToggle className={BUTTON_CLASS} />
    </div>
  );
};