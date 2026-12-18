import { useRef } from "react";
import { RiCloseCircleFill, RiCloseLine, RiLayoutGridLine, RiSearchLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { categoryKey } from "@/lib/presence-categories";
import { Button } from "@/ui/button";
import { Chip } from "@/ui/chip";
import { Input } from "@/ui/input";
import type { LibraryAuthor } from "@/lib/library-author";
import type { LibraryCategory } from "@/features/library/library-catalog";

type LibrarySearchBarProps = {
  query: string;
  onQueryChange: (query: string) => void;
  category: LibraryCategory;
  onClearCategory: () => void;
  author: LibraryAuthor | null;
  onClearAuthor: () => void;
  onOpenCategories: () => void;
};

export const LibrarySearchBar = ({ query, onQueryChange, category, onClearCategory, author, onClearAuthor, onOpenCategories }: LibrarySearchBarProps) => {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-3">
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
      {author && (
        <Chip active className="self-start" aria-label={`${t("action.clear")}: ${author.name}`} onClick={onClearAuthor}>
          {author.name}
          <RiCloseLine className="size-3.5" />
        </Chip>
      )}
      {category !== "all" && (
        <Chip active className="self-start" aria-label={`${t("action.clear")}: ${t(categoryKey(category))}`} onClick={onClearCategory}>
          {t(categoryKey(category))}
          <RiCloseLine className="size-3.5" />
        </Chip>
      )}
    </div>
  );
};