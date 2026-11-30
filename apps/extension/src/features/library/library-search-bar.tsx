import { useEffect, useRef, useState } from "react";
import { RiCloseCircleFill, RiCloseLine, RiLayoutGridLine, RiSearchLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { categoryKey } from "@/lib/presence-categories";
import { Button } from "@/ui/button";
import { Chip } from "@/ui/chip";
import { cn } from "@/ui/cn";
import { Input } from "@/ui/input";
import type { LibraryCategory } from "@/features/library/library-catalog";

const HEADER_HEIGHT = 56;

type LibrarySearchBarProps = {
  query: string;
  onQueryChange: (query: string) => void;
  category: LibraryCategory;
  onClearCategory: () => void;
  onOpenCategories: () => void;
};

export const LibrarySearchBar = ({ query, onQueryChange, category, onClearCategory, onOpenCategories }: LibrarySearchBarProps) => {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const bar = barRef.current;

    if (!bar) return;

    const observer = new IntersectionObserver(([entry]) => setStuck(entry.intersectionRatio < 1 && entry.boundingClientRect.top <= HEADER_HEIGHT), {
      rootMargin: `-${HEADER_HEIGHT + 1}px 0px 0px 0px`,
      threshold: 1
    });
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={barRef}
      className={cn(
        "sticky top-14 z-10 -mt-6 flex flex-col gap-3 border border-t-0 py-3",
        stuck ? "-mx-4 border-transparent px-8" : "rounded-b-lg border-line bg-surface/55 px-4 backdrop-blur-md"
      )}
    >
      {stuck && <div aria-hidden className="absolute -inset-x-[100vw] inset-y-0 -z-10 bg-bar backdrop-blur-md" />}
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Input
            ref={inputRef}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={t("library.search")}
            aria-label={t("library.search")}
            leading={<RiSearchLine />}
            trailing={
              query && (
                <button
                  type="button"
                  aria-label={t("action.clear")}
                  onClick={() => (onQueryChange(""), inputRef.current?.focus())}
                  className="flex size-6 items-center justify-center text-muted hover:text-ink"
                >
                  <RiCloseCircleFill />
                </button>
              )
            }
          />
        </div>
        <Button
          size="icon"
          variant={category === "all" ? "secondary" : "primary"}
          aria-label={t("library.categories")}
          title={t("library.categories")}
          onClick={onOpenCategories}
        >
          <RiLayoutGridLine className="size-4" />
        </Button>
      </div>
      {category !== "all" && (
        <Chip active className="self-start" aria-label={`${t("action.clear")}: ${t(categoryKey(category))}`} onClick={onClearCategory}>
          {t(categoryKey(category))}
          <RiCloseLine className="size-3.5" />
        </Chip>
      )}
    </div>
  );
};