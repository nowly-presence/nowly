import { useMemo } from "react";
import { RiApps2Line, RiBookOpenLine, RiBrushLine, RiChat3Line, RiFilmLine, RiGamepadLine, RiMoreLine, RiMusic2Line, RiSparkling2Line, RiToolsLine, RiVideoLine, type RemixiconComponentType } from "@remixicon/react";
import { BackHeader, ScreenBody } from "@/components/shared/screen";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { CATEGORIES, categoryKey } from "@/lib/presence-categories";
import { fromCatalog } from "@/lib/presence-view";
import type { PresenceMetadata } from "@/shared/types";
import { filterCatalog, type LibraryCategory } from "@/features/library/library-catalog";
import { LibraryCategoryCard } from "@/features/library/library-category-card";

const CATEGORY_ICONS: Record<PresenceMetadata["category"], RemixiconComponentType> = {
  streaming: RiFilmLine,
  music: RiMusic2Line,
  video: RiVideoLine,
  social: RiChat3Line,
  gaming: RiGamepadLine,
  tools: RiToolsLine,
  ai: RiSparkling2Line,
  learning: RiBookOpenLine,
  creator: RiBrushLine,
  other: RiMoreLine
};

const ICON_CLASS = "size-[18px]";

export const LibraryCategoriesView = () => {
  const { state } = useExtensionState();
  const { t, locale } = useI18n();
  const { pop, libraryCategory, setLibraryCategory } = useNav();
  const views = useMemo(() => state.catalog.items.map((item) => fromCatalog(item, locale)), [state.catalog.items, locale]);
  const popular = useMemo(() =>
    filterCatalog(views, {
      category: "all",
      query: "",
      sort: "popular",
      locale
    }), [views, locale]);
  const tiles = useMemo(() =>
    CATEGORIES.map((value) => ({
      value,
      presences: popular.filter((view) => view.category === value)
    })).filter(({ presences }) => presences.length > 0), [popular]);

  const choose = (category: LibraryCategory) => {
    setLibraryCategory(category);
    pop();
  };

  return (
    <>
      <BackHeader title={t("library.categories")} onBack={pop} backLabel={t("action.back")} />
      <ScreenBody>
        <div className="grid grid-cols-2 gap-3">
          <LibraryCategoryCard
            category="all"
            icon={<RiApps2Line className={ICON_CLASS} />}
            label={t("library.allPresences")}
            presences={popular}
            selected={libraryCategory === "all"}
            onChoose={() => choose("all")}
          />
          {tiles.map(({ value, presences }) => {
            const Icon = CATEGORY_ICONS[value];

            return (
              <LibraryCategoryCard
                key={value}
                category={value}
                icon={<Icon className={ICON_CLASS} />}
                label={t(categoryKey(value))}
                presences={presences}
                selected={libraryCategory === value}
                onChoose={() => choose(value)}
              />
            );
          })}
        </div>
      </ScreenBody>
    </>
  );
};