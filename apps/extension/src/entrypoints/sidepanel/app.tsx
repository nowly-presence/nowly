import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { RiStore2Fill, RiStore2Line, RiEditBoxFill, RiEditBoxLine, RiHome5Fill, RiHome5Line, RiSettings4Fill, RiSettings4Line, RiNewspaperFill, RiNewspaperLine, RiPuzzle2Fill, RiPuzzle2Line, RiGiftFill, RiGiftLine, RiTShirtFill, RiTShirtLine } from "@remixicon/react";
import { AnnouncementsBanner } from "@/features/announcements/announcements-banner";
import { FeatureReveal } from "@/components/shared/feature-reveal";
import { AppBackdrop } from "@/features/layout/app-backdrop";
import { Dock } from "@/features/layout/dock";
import { DOCK_TABS, normalizeDockLayout, restoreDockLayoutTabs, visibleDockTabs } from "@/shared/dock-layout";
import { useResolvedTheme } from "@/hooks/use-theme";
import { useTextSize } from "@/hooks/use-text-size";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav, type Route, type Tab } from "@/hooks/navigation-provider";
import { CreateChoiceSheet } from "@/features/create-choice/create-choice-sheet";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { TEXT_SIZE_REVEAL } from "@/shared/feature-reveal";
import { FeatureRevealProvider } from "@/hooks/feature-reveal-provider";
import { ActivityView } from "@/features/activity/activity-view";
import { DiscordIpcPrompt } from "@/features/discord-ipc/discord-ipc-prompt";
import { AccountChoicePrompt } from "@/features/settings/account-choice-sheet";
import { Header } from "@/features/layout/header";
import { Layer } from "@/features/layout/layer";
import { ReviewPrompt } from "@/features/review/review-prompt";
import { DiscordPrompt } from "@/features/discord-prompt/discord-prompt";
import { LegalGate } from "@/features/legal/legal-gate";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useEquippedPackages } from "@/hooks/equipped-packages";
import { useSeason } from "@/hooks/season-provider";
import { seasonTab } from "@/shared/season-tab";
import { assetUrl } from "@/shared/presence-assets";
import { AdventView } from "@/features/advent/advent-view";
import { OfferedGift } from "@/features/advent/offered-gift";
import { LockerView } from "@/features/locker/locker-view";
import { RecapPrompt } from "@/features/recap/recap-prompt";
import { CosmeticStage } from "@/features/cosmetic-stage/cosmetic-stage";
import { CreatorCosmeticsNotice } from "@/features/creator/creator-cosmetics-notice";
import { NewYearFinalCountdown } from "@/features/new-year/new-year-final-countdown";
import { NewYearOverlay } from "@/features/new-year/new-year-overlay";
import { Skeleton } from "@/ui/skeleton";

const CustomActivityEditorView = lazy(async () => ({
  default: (await import("@/features/custom-activity/custom-activity-editor-view")).CustomActivityEditorView
}));
const CustomActivityView = lazy(async () => ({ default: (await import("@/features/custom-activity/custom-activity-view")).CustomActivityView }));
const CreatorTab = lazy(async () => ({ default: (await import("@/features/creator/creator-tab")).CreatorTab }));
const CreatorView = lazy(async () => ({ default: (await import("@/features/creator/creator-view")).CreatorView }));
const ConnectionView = lazy(async () => ({ default: (await import("@/features/diagnostics/connection-view")).ConnectionView }));
const DiscordIpcView = lazy(async () => ({ default: (await import("@/features/discord-ipc/discord-ipc-view")).DiscordIpcView }));
const LibraryView = lazy(async () => ({ default: (await import("@/features/library/library-view")).LibraryView }));
const LibraryCategoriesView = lazy(async () => ({ default: (await import("@/features/library/library-categories-view")).LibraryCategoriesView }));
const RuntimeLogsView = lazy(async () => ({ default: (await import("@/features/runtime-logs/runtime-logs-view")).RuntimeLogsView }));
const OnboardingView = lazy(async () => ({ default: (await import("@/features/onboarding/onboarding-view")).OnboardingView }));
const PresenceDetailView = lazy(async () => ({ default: (await import("@/features/presence/presence-detail-view")).PresenceDetailView }));
const SettingsView = lazy(async () => ({ default: (await import("@/features/settings/settings-view")).SettingsView }));
const AnnouncementsView = lazy(async () => ({ default: (await import("@/features/announcements/announcements-view")).AnnouncementsView }));
const AnnouncementsDetailView = lazy(async () => ({ default: (await import("@/features/announcements/announcements-detail-view")).AnnouncementsDetailView }));

const RecapView = lazy(async () => ({ default: (await import("@/features/recap/recap-view")).RecapView }));
const ReportChatView = lazy(async () => ({ default: (await import("@/features/reports/report-chat-view")).ReportChatView }));

const PanelLoading = () => (
  <div aria-busy="true" className="flex flex-col gap-4 p-5">
    <Skeleton className="h-6 w-1/2" />
    <Skeleton className="h-24 w-full" />
    <Skeleton className="h-24 w-full" />
  </div>
);

const TABS = DOCK_TABS;
const CUSTOM_ACTIVITY_REVEAL = {
  id: "custom-activity",
  version: "2.4.0"
} as const;
const CREATOR_REVEAL = {
  id: "creator",
  version: "2.6.0"
} as const;
const ACCOUNT_SYNC_REVEAL = {
  id: "account-sync",
  version: "2.3.0"
} as const;

const routeKey = (route: Route, depth: number) => `${depth}:${JSON.stringify(route)}`;

export const App = () => (
  <LegalGate>
    <AppContent />
  </LegalGate>
);

const AppContent = () => {
  const { state, updateSettings } = useExtensionState();
  const { t } = useI18n();
  const { tab: storedTab, stack, setTab, pop } = useNav();
  const { today, seasonal } = useSeason();
  const { developerPreview, owned } = useCosmetics();
  const season = seasonTab({
    date: today,
    seasonal,
    choice: state.settings.adventTab,
    owned: owned.length,
    preview: developerPreview
  });
  const tab = storedTab === "advent" && !season ? "activity" : storedTab;
  const equippedPackages = useEquippedPackages(seasonal);
  const creating = stack.at(-1)?.name === "creator";
  const packages = useMemo(() => (creating ? equippedPackages.filter(({ manifest }) => manifest.type === "decor") : equippedPackages), [
    creating,
    equippedPackages
  ]);
  const themed = packages.some(({ manifest }) => manifest.appearance === "dark");
  const theme = useResolvedTheme(themed ? "dark" : state.settings.appearance);
  useTextSize(state.settings.textSize);
  const mainRef = useRef<HTMLElement>(null);
  const [visited, setVisited] = useState<Set<Tab>>(() => new Set([tab]));

  useEffect(() => {
    setVisited((current) => (current.has(tab) ? current : new Set(current).add(tab)));
  }, [tab]);

  const onboarding = state.ready && (!state.onboarding.onboardingCompleted || state.onboarding.devReplayOnboarding);
  const showAnnouncement = !onboarding && tab === "activity" && stack.length === 0;

  if (onboarding) {
    return (
      <main className="scroll-thin h-full overflow-y-auto">
        <Suspense fallback={<PanelLoading />}>
          <OnboardingView theme={theme} />
        </Suspense>
      </main>
    );
  }

  const live = Boolean(state.activity) && !state.settings.presencePaused;
  const cover = state.activity?.presence.largeImage;
  const activityArt =
    live && state.activity
      ? {
          src: cover?.startsWith("https://") ? cover : assetUrl(state.activity.slug, "logo"),
          start: state.activity.presence.startTime,
          end: state.activity.presence.endTime
        }
      : undefined;
  const focusedRoute = stack.at(-1)?.name;
  const focused = focusedRoute === "creator" || focusedRoute === "report" || focusedRoute === "recap";

  const selectTab = (next: Tab) => {
    if (next === tab && stack.length === 0) {
      mainRef.current?.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.scrollTo({
        top: 0,
        behavior: "smooth"
      });
      return;
    }

    setTab(next);
  };

  return (
    <FeatureRevealProvider enabled={state.ready && stack.length === 0}>
      <div className="relative isolate flex h-full flex-col overflow-hidden">
        <AppBackdrop />
        {packages.length > 0 && <CosmeticStage packages={packages} />}
        {creating && equippedPackages.length > packages.length && <CreatorCosmeticsNotice />}
        {showAnnouncement && <AnnouncementsBanner />}
        <main ref={mainRef} className="relative min-h-0 flex-1 overflow-hidden">
          {TABS.filter((value) => visited.has(value)).map((value) => (
            <Layer key={value} tab={value} active={stack.length === 0 && value === tab}>
              <Header theme={theme} />
              <Suspense fallback={<PanelLoading />}>
                {value === "activity" && <ActivityView />}
                {value === "announcements" && <AnnouncementsView />}
                {value === "store" && <LibraryView />}
                {value === "custom" && <CustomActivityView />}
                {value === "creator" && <CreatorTab />}
                {value === "settings" && <SettingsView />}
                {value === "advent" && (season === "calendar" ? <AdventView /> : <LockerView />)}
              </Suspense>
            </Layer>
          ))}
          {stack.map((route, depth) => (
            <Layer key={routeKey(route, depth)} active={depth === stack.length - 1} className="animate-push">
              <Suspense fallback={<PanelLoading />}>
                {route.name === "presence" && <PresenceDetailView slug={route.slug} report={route.report} />}
                {route.name === "announcement" && <AnnouncementsDetailView id={route.id} />}
                {route.name === "connection" && <ConnectionView />}
                {route.name === "logs" && <RuntimeLogsView />}
                {route.name === "custom-activity" && <CustomActivityEditorView id={route.id} template={route.template} seed={route.seed} />}
                {route.name === "discord-ipc" && <DiscordIpcView />}
                {route.name === "creator" && <CreatorView presenceSlug={route.presenceSlug} draftId={route.draftId} step={route.step} seed={route.seed} />}
                {route.name === "report" && <ReportChatView id={route.id} />}
                {route.name === "library-categories" && <LibraryCategoriesView />}
                {route.name === "locker" && <LockerView onBack={pop} />}
                {route.name === "recap" && <RecapView onClose={pop} />}
              </Suspense>
            </Layer>
          ))}
          {!focused && (
            <Dock<Tab>
              label={t("nav.label")}
              layout={normalizeDockLayout(state.settings.dockLayout, visibleDockTabs(state.settings.hiddenDockTabs, season !== null))}
              onLayoutChange={(dockLayout) => void updateSettings({ dockLayout: restoreDockLayoutTabs(dockLayout, DOCK_TABS) })}
              value={tab}
              onChange={selectTab}
              items={[
                ...(season
                  ? [
                      {
                        value: "advent" as const,
                        label: t(season === "calendar" ? "nav.advent" : "locker.title"),
                        icon: season === "calendar" ? <RiGiftLine className="size-[18px]" /> : <RiTShirtLine className="size-[18px]" />,
                        activeIcon: season === "calendar" ? <RiGiftFill className="size-[18px]" /> : <RiTShirtFill className="size-[18px]" />
                      }
                    ]
                  : []),
                {
                  value: "activity",
                  label: t("nav.activity"),
                  icon: <RiHome5Line className="size-[18px]" />,
                  activeIcon: <RiHome5Fill className="size-[18px]" />,
                  art: activityArt
                },
                {
                  value: "creator",
                  label: t("nav.creator"),
                  icon: <RiPuzzle2Line className="size-[18px]" />,
                  activeIcon: <RiPuzzle2Fill className="size-[18px]" />,
                  wrap: (button) => (
                    <FeatureReveal
                      {...CREATOR_REVEAL}
                      nextId={TEXT_SIZE_REVEAL.id}
                      onNext={() => setTab("settings")}
                      text={t("reveal.creator")}
                      hint={t("reveal.creatorHint")}
                    >
                      {button}
                    </FeatureReveal>
                  )
                },
                {
                  value: "store",
                  label: t("nav.library"),
                  icon: <RiStore2Line className="size-[18px]" />,
                  activeIcon: <RiStore2Fill className="size-[18px]" />
                },
                {
                  value: "custom",
                  label: t("nav.custom"),
                  icon: <RiEditBoxLine className="size-[18px]" />,
                  activeIcon: <RiEditBoxFill className="size-[18px]" />,
                  wrap: (button) => (
                    <FeatureReveal {...CUSTOM_ACTIVITY_REVEAL} text={t("reveal.customActivity")} hint={t("reveal.customActivityHint")}>
                      {button}
                    </FeatureReveal>
                  )
                },
                {
                  value: "announcements",
                  label: t("nav.announcements"),
                  icon: <RiNewspaperLine className="size-[18px]" />,
                  activeIcon: <RiNewspaperFill className="size-[18px]" />,
                  wrap: (button) => (
                    <FeatureReveal id="announcements" version="2.5.0" text={t("reveal.announcements")} hint={t("reveal.announcementsHint")}>
                      {button}
                    </FeatureReveal>
                  )
                },
                {
                  value: "settings",
                  label: t("nav.settings"),
                  icon: <RiSettings4Line className="size-[18px]" />,
                  activeIcon: <RiSettings4Fill className="size-[18px]" />,
                  wrap: (button) => (
                    <FeatureReveal {...ACCOUNT_SYNC_REVEAL} text={t("reveal.accountSync")} hint={t("reveal.accountSyncHint")}>
                      {button}
                    </FeatureReveal>
                  )
                }
              ]}
            />
          )}
          <ReviewPrompt />
          <DiscordPrompt />
          <DiscordIpcPrompt />
          <AccountChoicePrompt />
          <OfferedGift />
          <RecapPrompt />
          <CreateChoiceSheet />
          <NewYearOverlay />
          <NewYearFinalCountdown />
        </main>
      </div>
    </FeatureRevealProvider>
  );
};