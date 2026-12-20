import { useEffect, useMemo, useState } from "react";
import { RiSignalWifiErrorLine } from "@remixicon/react";
import { ScreenBody, ScreenTitle } from "@/components/shared/screen";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { formatCompact } from "@/lib/format";
import { fromCatalog } from "@/lib/presence-view";
import { Button } from "@/ui/button";
import { Card } from "@/ui/card";
import { DotSeparator } from "@/ui/dot-separator";
import { EmptyState } from "@/ui/empty-state";
import { LiveDot } from "@/ui/live-dot";
import { Skeleton } from "@/ui/skeleton";
import { filterCatalog, newPresenceSlugs, trendingPresences, type LibrarySort } from "@/features/library/catalog";
import { LibraryResultsSection } from "@/features/library/results-section";
import { LibrarySearchBar } from "@/features/library/search-bar";
import { useStuck } from "@/features/library/use-stuck";
import { cn } from "@/ui/cn";
import { TrendingCarousel } from "@/features/library/trending-carousel";

export const LibraryView = () => {
  const { state, refresh } = useExtensionState();
  const { t, locale } = useI18n();
  const { push, libraryQuery, setLibraryQuery, libraryCategory: category, setLibraryCategory, libraryAuthor, setLibraryAuthor } = useNav();
  const [sort, setSort] = useState<LibrarySort>("popular");
  const { ref: toolbarRef, stuck } = useStuck();

  useEffect(() => {
    void refresh.catalog();
  }, [refresh]);

  const hideInstalled = state.settings.hideInstalledInLibrary === true;
  const views = useMemo(() => state.catalog.items.map((item) => fromCatalog(item, locale)).filter((view) => !hideInstalled || !state.presences[view.slug]), [
    state.catalog.items,
    state.presences,
    hideInstalled,
    locale
  ]);
  const activeNow = useMemo(() => views.reduce((sum, view) => sum + (view.activeUsers ?? 0), 0), [views]);
  const results = useMemo(() =>
    filterCatalog(views, {
      category,
      author: libraryAuthor,
      query: libraryQuery,
      sort,
      locale
    }), [views, category, libraryAuthor, libraryQuery, sort, locale]);
  const trending = useMemo(() => trendingPresences(views), [views]);
  const newSlugs = useMemo(() => newPresenceSlugs(views), [views]);

  const browsing = !libraryQuery.trim() && category === "all" && !libraryAuthor;
  const loading = state.catalog.status === "loading" || state.catalog.status === "idle";

  const counts =
    views.length > 0 ? (
      <span className="flex items-center gap-1.5">
        {t("library.count", { count: views.length })}
        {activeNow > 0 && (
          <>
            <DotSeparator />
            <LiveDot />
            {t("library.activeNow", { count: formatCompact(activeNow, locale) })}
          </>
        )}
      </span>
    ) : (
      t("library.subtitle")
    );

  return (
    <ScreenBody>
      <ScreenTitle title={t("library.title")} subtitle={counts} />
      <div ref={toolbarRef} className={cn("sticky top-14 z-10 -mt-3 flex flex-col gap-2 py-2", stuck && "gap-2.5 pt-3 pb-3.5")}>
        {stuck && (
          <span aria-hidden className="absolute -top-14 bottom-0 left-1/2 -z-10 w-screen -translate-x-1/2 border-b border-line bg-bar backdrop-blur-md" />
        )}
        <LibrarySearchBar
          query={libraryQuery}
          onQueryChange={setLibraryQuery}
          category={category}
          onClearCategory={() => setLibraryCategory("all")}
          author={libraryAuthor}
          onClearAuthor={() => setLibraryAuthor(null)}
          onOpenCategories={() => push({ name: "library-categories" })}
        />
        {stuck && views.length > 0 && <p className="px-1 text-label-md text-muted">{counts}</p>}
      </div>
      {state.catalog.status === "error" && views.length === 0 ? (
        <Card>
          <EmptyState
            icon={<RiSignalWifiErrorLine className="size-5" />}
            title={t("library.errorTitle")}
            description={t("library.errorDescription")}
            action={
              <Button variant="secondary" onClick={() => void refresh.catalog(true)}>
                {t("action.retry")}
              </Button>
            }
          />
        </Card>
      ) : loading && views.length === 0 ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-36 rounded-lg" />
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-16" />
          ))}
        </div>
      ) : (
        <>
          {browsing && <TrendingCarousel views={trending} />}
          <LibraryResultsSection
            results={results}
            newSlugs={newSlugs}
            browsing={browsing}
            query={libraryQuery}
            category={category}
            authorName={libraryAuthor?.name}
            sort={sort}
            onSortChange={setSort}
          />
        </>
      )}
    </ScreenBody>
  );
};