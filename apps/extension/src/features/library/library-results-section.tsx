import { useEffect, useState } from "react";
import { RiDiscordLine, RiMagicLine, RiSearchLine } from "@remixicon/react";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { usePopupMode } from "@/hooks/popup-mode";
import { useNav } from "@/hooks/navigation-provider";
import { usePresenceActions } from "@/hooks/use-presence-actions";
import { categoryKey } from "@/lib/presence-categories";
import type { PresenceView } from "@/lib/presence-view";
import { openUrl } from "@/shared/browser-links";
import { DISCORD_INVITE_URL } from "@/shared/constants";
import { Button } from "@/ui/button";
import { Card, Group } from "@/ui/card";
import { EmptyState } from "@/ui/empty-state";
import { Section } from "@/ui/section";
import { Segmented } from "@/ui/segmented";
import { pageCount as countPages, paginate, type LibraryCategory, type LibrarySort } from "@/features/library/library-catalog";
import { LibraryPagination } from "@/features/library/library-pagination";
import { LibraryPresenceRow } from "@/features/library/library-presence-row";

type LibraryResultsSectionProps = {
  results: PresenceView[];
  newSlugs: Set<string>;
  browsing: boolean;
  query: string;
  category: LibraryCategory;
  authorName?: string;
  sort: LibrarySort;
  onSortChange: (sort: LibrarySort) => void;
};

export const LibraryResultsSection = ({ results, newSlugs, browsing, query, category, authorName, sort, onSortChange }: LibraryResultsSectionProps) => {
  const { state } = useExtensionState();
  const { t } = useI18n();
  const { push, setTab } = useNav();
  const popup = usePopupMode();
  const actions = usePresenceActions();
  const [page, setPage] = useState(1);
  const totalPages = countPages(results.length);
  const currentPage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [query, category, sort]);

  return (
    <Section
      title={
        browsing
          ? t("library.allPresences")
          : t("library.results", { count: results.length })
      }
      action={
        <Segmented
          label={t("library.sort")}
          value={sort}
          onChange={onSortChange}
          className="w-auto"
          options={[
            {
              value: "popular",
              label: t("library.sortPopular")
            },
            {
              value: "new",
              label: t("library.sortNew")
            },
            {
              value: "name",
              label: t("library.sortName")
            }
          ]}
        />
      }
    >
      {results.length === 0 ? (
        <Card>
          <EmptyState
            icon={<RiSearchLine className="size-5" />}
            title={t("library.noResults", { query: query.trim() || authorName || t(categoryKey(category === "all" ? "other" : category)) })}
            description={t("library.noResultsDescription")}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon={<RiMagicLine />} disabled={popup} onClick={() => setTab("creator")}>
                  {t("creator.cta.create")}
                </Button>
                <Button variant="secondary" icon={<RiDiscordLine />} onClick={() => openUrl(DISCORD_INVITE_URL)}>
                  {t("library.request")}
                </Button>
              </div>
            }
          />
        </Card>
      ) : (
        <Group>
          {paginate(results, currentPage).map((view) => (
            <LibraryPresenceRow
              key={view.slug}
              view={view}
              isNew={newSlugs.has(view.slug)}
              installed={Boolean(state.presences[view.slug])}
              installing={actions.pending === view.slug}
              showPublishedDate={sort === "new"}
              onOpen={() =>
                push({
                  name: "presence",
                  slug: view.slug
                })
              }
              onInstall={() => void actions.install(view.slug, view.name)}
            />
          ))}
        </Group>
      )}
      {totalPages > 1 && <LibraryPagination page={currentPage} pageCount={totalPages} onPageChange={setPage} />}
    </Section>
  );
};