import { useEffect, useMemo, useRef, useState } from "react";
import { DOCK_TAB_ICONS } from "@/components/shared/dock-tab-icons";
import { AnnouncementsBanner } from "@/features/announcements/banner";
import { FeatureReveal } from "@/components/shared/feature-reveal";
import { AppBackdrop } from "@/features/layout/app-backdrop";
import { Dock } from "@/components/shared/dock";
import { DOCK_TABS, normalizeDockLayout, restoreDockLayoutTabs, visibleDockTabs } from "@/shared/dock-layout";
import { useResolvedTheme } from "@/hooks/use-theme";
import { useTextSize } from "@/hooks/use-text-size";
import { useI18n } from "@/hooks/i18n-provider";
import { isSheetRoute, useNav, type Route, type Tab } from "@/hooks/navigation-provider";
import { CreateChoiceSheet } from "@/features/create-choice/sheet";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { AI_ASSISTANT_REVEAL, CREATION_SPACE_REVEAL, DISCORD_ACCOUNTS_REVEAL, PRESENCE_SHEET_REVEAL } from "@/shared/feature-reveal";
import { FeatureRevealProvider } from "@/hooks/feature-reveal-provider";
import { DiscordIpcPrompt } from "@/features/discord-ipc/prompt";
import { AccountChoicePrompt } from "@/features/settings/account-choice-sheet";
import { Header } from "@/features/layout/header";
import { Layer } from "@/features/layout/layer";
import { SheetLayer } from "@/features/layout/sheet-layer";
import { ReviewPrompt } from "@/features/review/prompt";
import { DiscordPrompt } from "@/features/discord-prompt/discord-prompt";
import { LegalGate } from "@/features/legal/gate";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useEquippedPackages } from "@/hooks/equipped-packages";
import { useSeason } from "@/hooks/season-provider";
import { seasonTab } from "@/shared/season-tab";
import { assetUrl } from "@/shared/presence-assets";
import { OfferedGift } from "@/features/advent/offered-gift";
import { RecapPrompt } from "@/features/recap/prompt";
import { CosmeticStage } from "@/features/cosmetic-stage/cosmetic-stage";
import { CreatorCosmeticsNotice } from "@/features/creator/cosmetics-notice";
import { useAiPanel } from "@/hooks/ai-panel";
import { AiSheet } from "@/entrypoints/sidepanel/ai-sheet";
import { useAiSession } from "@/features/ai-builder/session";
import { FollowCosmeticsNotice } from "@/features/ai-builder/follow-cosmetics-notice";
import { FollowOverlay } from "@/features/ai-builder/follow-overlay";
import { OnboardingView } from "@/features/onboarding/view";
import { RouteView, TabView } from "@/entrypoints/sidepanel/views";
import { NewYearFinalCountdown } from "@/features/new-year/new-year-final-countdown";
import { NewYearOverlay } from "@/features/new-year/new-year-overlay";

const TABS = DOCK_TABS;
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
  const { following } = useAiSession();
  const aiOpen = useAiPanel();
  const packages = useMemo(() => (creating || following ? [] : equippedPackages), [creating, following, equippedPackages]);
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
        <OnboardingView theme={theme} />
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
  const focused = focusedRoute === "creator" || focusedRoute === "custom-activity" || focusedRoute === "report" || focusedRoute === "recap";
  const sheeted = isSheetRoute(stack.at(-1));
  const pageDepth = stack.reduce((last, route, index) => (isSheetRoute(route) ? last : index), -1);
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
        {creating && !following && equippedPackages.length > packages.length && <CreatorCosmeticsNotice />}
        {following && equippedPackages.length > 0 && <FollowCosmeticsNotice />}
        {showAnnouncement && <AnnouncementsBanner />}
        <main ref={mainRef} className={following && !aiOpen ? "relative mb-[76px] min-h-0 flex-1 overflow-hidden" : "relative min-h-0 flex-1 overflow-hidden"}>
          {TABS.filter((value) => visited.has(value)).map((value) => (
            <Layer key={value} tab={value} active={stack.length === 0 && value === tab} behind={sheeted && pageDepth < 0 && value === tab}>
              <Header theme={theme} />
              <TabView tab={value} season={season} />
            </Layer>
          ))}
          {stack.map((route, depth) =>
            isSheetRoute(route) ? (
              <SheetLayer key={routeKey(route, depth)} active={depth === stack.length - 1} closeLabel={t("action.close")} onClose={pop}>
                <RouteView route={route} onClose={pop} />
              </SheetLayer>
            ) : (
              <Layer key={routeKey(route, depth)} active={depth === stack.length - 1} behind={sheeted && depth === pageDepth} className="animate-push">
                <RouteView route={route} onClose={pop} />
              </Layer>
            )
          )}
          {following && <FollowOverlay />}
          {!focused && !sheeted && !following && !aiOpen && (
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
                        ...DOCK_TAB_ICONS[season === "calendar" ? "calendar" : "locker"]
                      }
                    ]
                  : []),
                {
                  value: "activity",
                  label: t("nav.activity"),
                  ...DOCK_TAB_ICONS.activity,
                  art: activityArt
                },
                {
                  value: "creator",
                  label: t("nav.creator"),
                  ...DOCK_TAB_ICONS.creator,
                  wrap: (button) => (
                    <FeatureReveal
                      {...CREATION_SPACE_REVEAL}
                      nextId={AI_ASSISTANT_REVEAL.id}
                      onNext={() => setTab("creator")}
                      text={t("reveal.creationSpace")}
                      hint={t("reveal.creationSpaceHint")}
                    >
                      {button}
                    </FeatureReveal>
                  )
                },
                {
                  value: "store",
                  label: t("nav.library"),
                  ...DOCK_TAB_ICONS.store,
                  wrap: (button) => (
                    <FeatureReveal
                      {...PRESENCE_SHEET_REVEAL}
                      chained
                      nextId={DISCORD_ACCOUNTS_REVEAL.id}
                      text={t("reveal.presenceSheet")}
                      hint={t("reveal.presenceSheetHint")}
                    >
                      {button}
                    </FeatureReveal>
                  )
                },
                {
                  value: "announcements",
                  label: t("nav.announcements"),
                  ...DOCK_TAB_ICONS.announcements,
                  wrap: (button) => (
                    <FeatureReveal id="announcements" version="2.5.0" text={t("reveal.announcements")} hint={t("reveal.announcementsHint")}>
                      {button}
                    </FeatureReveal>
                  )
                },
                {
                  value: "settings",
                  label: t("nav.settings"),
                  ...DOCK_TAB_ICONS.settings,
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
        <AiSheet />
      </div>
    </FeatureRevealProvider>
  );
};