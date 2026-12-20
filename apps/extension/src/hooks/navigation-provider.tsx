import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { clearPendingSidepanelNav, loadPendingSidepanelNav, loadPersistedAppView, persistAppView, SIDEPANEL_NAV_KEY } from "@/shared/sidepanel-view";
import type { CreatorSeed } from "@/shared/creator/creator-seed";
import type { LibraryAuthor } from "@/lib/library-author";
import type { CreatorStep } from "@nowly/presence-creator/creator-types";
import type { PersistedAppView, PresenceMetadata } from "@/shared/types";

export type Tab = PersistedAppView;

export type Route = {
  name: "announcement";
  id: string;
} | {
  name: "presence";
  slug: string;
  report?: boolean;
} | {
  name: "connection";
} | {
  name: "logs";
} | {
  name: "custom-activity";
  id: string | null;
  template?: string;
  seed?: CreatorSeed;
} | {
  name: "discord-ipc";
} | {
  name: "creator";
  presenceSlug?: string;
  draftId?: string;
  step?: CreatorStep;
  seed?: CreatorSeed;
} | {
  name: "report";
  id: string;
} | {
  name: "library-categories";
} | {
  name: "locker";
} | {
  name: "recap";
};

export const isSheetRoute = (route: Route | undefined) => route?.name === "presence" || route?.name === "announcement";

type NavValue = {
  tab: Tab;
  route: Route | null;
  stack: Route[];
  libraryQuery: string;
  libraryAuthor: LibraryAuthor | null;
  createSeed: CreatorSeed | null;
  closeCreateChoice: () => void;
  libraryCategory: PresenceMetadata["category"] | "all";
  setTab: (tab: Tab) => void;
  push: (route: Route) => void;
  pop: () => void;
  setLibraryQuery: (query: string) => void;
  setLibraryCategory: (category: PresenceMetadata["category"] | "all") => void;
  setLibraryAuthor: (author: LibraryAuthor | null) => void;
  openLibraryByAuthor: (author: LibraryAuthor) => void;
};

const NavContext = createContext<NavValue | null>(null);

export const NavigationProvider = ({ children }: {
  children: ReactNode;
}) => {
  const [tab, setTabState] = useState<Tab>("activity");
  const [stack, setStack] = useState<Route[]>([]);
  const [libraryQuery, setLibraryQuery] = useState("");
  const [libraryAuthor, setLibraryAuthor] = useState<LibraryAuthor | null>(null);
  const [createSeed, setCreateSeed] = useState<CreatorSeed | null>(null);
  const closeCreateChoice = useCallback(() => setCreateSeed(null), []);
  const [libraryCategory, setLibraryCategory] = useState<PresenceMetadata["category"] | "all">("all");

  const setTab = useCallback((next: Tab) => {
    setTabState(next);
    setStack([]);
    persistAppView(next);
  }, []);

  const openLibraryByAuthor = useCallback((author: LibraryAuthor) => {
    setLibraryAuthor(author);
    setLibraryCategory("all");
    setLibraryQuery("");
    setTab("store");
  }, [setTab]);

  const push = useCallback((route: Route) =>
    setStack((current) => {
      const active = current.at(-1);

      return route.name === "announcement" && active?.name === "announcement" && active.id === route.id ? current : [...current, route];
    }), []);
  const pop = useCallback(() => setStack((current) => current.slice(0, -1)), []);

  useEffect(() => {
    const applyPending = async () => {
      const pending = await loadPendingSidepanelNav();

      if (!pending || Date.now() - pending.at > 60_000) return;

      await clearPendingSidepanelNav();
      setTabState(pending.view);
      if (pending.query !== undefined) setLibraryQuery(pending.query);
      setCreateSeed(pending.seed ?? null);
      setStack(
        pending.draftId
          ? [
              {
                name: "creator",
                draftId: pending.draftId,
                step: "review"
              }
            ]
          : pending.reportId
            ? [
                {
                  name: "report",
                  id: pending.reportId
                }
              ]
            : pending.slug
              ? [
                  {
                    name: "presence",
                    slug: pending.slug
                  }
                ]
              : []
      );
    };
    void loadPersistedAppView().then(setTabState).then(applyPending);
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && SIDEPANEL_NAV_KEY in changes && changes[SIDEPANEL_NAV_KEY].newValue) void applyPending();
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  const value = useMemo(() => ({
    tab,
    route: stack.at(-1) ?? null,
    stack,
    libraryQuery,
    libraryAuthor,
    createSeed,
    closeCreateChoice,
    setTab,
    push,
    pop,
    setLibraryQuery,
    libraryCategory,
    setLibraryCategory,
    setLibraryAuthor,
    openLibraryByAuthor
  }), [tab, stack, libraryQuery, libraryAuthor, createSeed, closeCreateChoice, libraryCategory, setTab, push, pop, openLibraryByAuthor]);
  return (
    <NavContext.Provider value={value}>
      {children}
    </NavContext.Provider>
  );
};

export const useNav = (): NavValue => {
  const value = useContext(NavContext);

  if (!value) throw new Error("useNav must be used inside <NavigationProvider>");

  return value;
};