"use client";

import { useOpenSearch } from "@/features/docs-content/components/search-provider";
import { cn } from "@nowly/ui";
import { RiSearchLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useEffect, useState, type FC } from "react";

export const SearchTrigger: FC<{
  className?: string;
  size?: "default" | "lg";
}> = ({ className, size = "default" }) => {
  const t = useTranslations("docsUi");
  const openSearch = useOpenSearch();
  const [shortcut, setShortcut] = useState("Ctrl K");

  useEffect(() => {
    if (/mac|iphone|ipad/i.test(navigator.userAgent)) setShortcut("⌘ K");
  }, []);

  return (
    <button
      type="button"
      onClick={openSearch}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-[12px] bg-foreground/[0.04] text-left text-muted-foreground shadow-[0_0_0_1px_rgba(228,242,255,0.08)] transition-colors hover:bg-foreground/[0.07] hover:text-foreground",
        size === "lg" ? "h-14 px-5 text-base" : "h-10 px-3 text-sm",
        className
      )}
    >
      <RiSearchLine className={size === "lg" ? "size-5" : "size-4"} />
      <span className="flex-1 truncate">{t("search-placeholder")}</span>
      <kbd className="hidden rounded-md bg-foreground/10 px-1.5 py-0.5 font-sans text-[0.7rem] text-muted-foreground sm:inline">{shortcut}</kbd>
    </button>
  );
};