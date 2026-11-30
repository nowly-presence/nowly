import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { RiApps2Fill, RiApps2Line, RiQuillPenFill, RiQuillPenLine, RiPulseFill, RiPulseLine, RiSettings3Fill, RiSettings3Line, RiMegaphoneFill, RiMegaphoneLine, RiMagicFill, RiMagicLine, RiGiftFill, RiGiftLine, RiArchiveFill, RiArchiveLine } from "@remixicon/react";
import { AnnouncementsBanner } from "@/features/announcements/announcements-banner";
import { FeatureReveal } from "@/components/shared/feature-reveal";
import { AppBackdrop } from "@/features/layout/app-backdrop";
import { Dock } from "@/features/layout/dock";
import { DOCK_TABS, normalizeDockLayout, restoreDockLayoutTabs, visibleDockTabs } from "@/shared/dock-layout";
import { useResolvedTheme } from "@/hooks/use-theme";
import { useTextSize } from "@/hooks/use-text-size";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav, type Route, type Tab } from "@/hooks/navigation-provider";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { TEXT_SIZE_REVEAL } from "@/shared/feature-reveal";
import { FeatureRevealProvider } from "@/hooks/feature-reveal-provider";
import { ActivityView } from "@/features/activity/activity-view";
import { DiscordIpcPrompt } from "@/features/discord-ipc/discord-ipc-prompt";
import { AccountChoicePrompt } from "@/features/settings/account-choice-sheet";
import { Header } from "@/features/layout/header";
import { Layer } from "@/features/layout/layer";
import { ReviewPrompt } from "@/features/review/review-prompt";
import { LegalGate } from "@/features/legal/legal-gate";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useEquippedPackages } from "@/hooks/equipped-packages";
import { useSeason } from "@/hooks/season-provider";
import { seasonTab } from "@/shared/season-tab";
import { AdventView } from "@/features/advent/advent-view";
import { OfferedGift } from "@/features/advent/offered-gift";
import { LockerView } from "@/features/locker/locker-view";
import { CosmeticStage } from "@/features/cosmetic-stage/cosmetic-stage";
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

const ReportChatView = lazy(async () => ({ default: (await import("@/features/reports/report-chat-view")).ReportChatView }));
const AdminReportsView = lazy(async () => ({ default: (await import("@/features/admin/admin-reports-view")).AdminReportsView }));
const AdminReportView = lazy(async () => ({ default: (await import("@/features/admin/admin-report-view")).AdminReportView }));
const AdminView = lazy(async () => ({ default: (await import("@/features/admin/admin-view")).AdminView }));
const AdminReviewView = lazy(async () => ({ default: (await import("@/features/admin/admin-review-view")).AdminReviewView }));
const AdminAnnouncementView = lazy(async () => ({ default: (await import("@/features/admin/admin-announcement-view")).AdminAnnouncementView }));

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
  const packages = useEquippedPackages(seasonal);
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
  const focusedRoute = stack.at(-1)?.name;
  const focused = focusedRoute === "creator" || focusedRoute === "report" || focusedRoute === "admin-report";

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
                {route.name === "presence" && <PresenceDetailView slug={route.slug} />}
                {route.name === "announcement" && <AnnouncementsDetailView id={route.id} />}
                {route.name === "connection" && <ConnectionView />}
                {route.name === "logs" && <RuntimeLogsView />}
                {route.name === "custom-activity" && <CustomActivityEditorView id={route.id} template={route.template} />}
                {route.name === "discord-ipc" && <DiscordIpcView />}
                {route.name === "creator" && <CreatorView presenceSlug={route.presenceSlug} draftId={route.draftId} />}
                {route.name === "report" && <ReportChatView id={route.id} />}
                {route.name === "admin" && <AdminView />}
                {route.name === "admin-reports" && <AdminReportsView />}
                {route.name === "admin-report" && <AdminReportView id={route.id} />}
                {route.name === "admin-review" && <AdminReviewView id={route.id} />}
                {route.name === "admin-announcement" && <AdminAnnouncementView />}
                {route.name === "library-categories" && <LibraryCategoriesView />}
                {route.name === "locker" && <LockerView onBack={pop} />}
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
                        icon: season === "calendar" ? <RiGiftLine className="size-[18px]" /> : <RiArchiveLine className="size-[18px]" />,
                        activeIcon: season === "calendar" ? <RiGiftFill className="size-[18px]" /> : <RiArchiveFill className="size-[18px]" />
                      }
                    ]
                  : []),
                {
                  value: "activity",
                  label: t("nav.activity"),
                  icon: <RiPulseLine className="size-[18px]" />,
                  activeIcon: <RiPulseFill className="size-[18px]" />,
                  badge: live ? "live" : undefined
                },
                {
                  value: "creator",
                  label: t("nav.creator"),
                  icon: <RiMagicLine className="size-[18px]" />,
                  activeIcon: <RiMagicFill className="size-[18px]" />,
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
                  icon: <RiApps2Line className="size-[18px]" />,
                  activeIcon: <RiApps2Fill className="size-[18px]" />
                },
                {
                  value: "custom",
                  label: t("nav.custom"),
                  icon: <RiQuillPenLine className="size-[18px]" />,
                  activeIcon: <RiQuillPenFill className="size-[18px]" />,
                  wrap: (button) => (
                    <FeatureReveal {...CUSTOM_ACTIVITY_REVEAL} text={t("reveal.customActivity")} hint={t("reveal.customActivityHint")}>
                      {button}
                    </FeatureReveal>
                  )
                },
                {
                  value: "announcements",
                  label: t("nav.announcements"),
                  icon: <RiMegaphoneLine className="size-[18px]" />,
                  activeIcon: <RiMegaphoneFill className="size-[18px]" />,
                  wrap: (button) => (
                    <FeatureReveal id="announcements" version="2.5.0" text={t("reveal.announcements")} hint={t("reveal.announcementsHint")}>
                      {button}
                    </FeatureReveal>
                  )
                },
                {
                  value: "settings",
                  label: t("nav.settings"),
                  icon: <RiSettings3Line className="size-[18px]" />,
                  activeIcon: <RiSettings3Fill className="size-[18px]" />,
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
          <DiscordIpcPrompt />
          <AccountChoicePrompt />
          <OfferedGift />
        </main>
      </div>
    </FeatureRevealProvider>
  );
};