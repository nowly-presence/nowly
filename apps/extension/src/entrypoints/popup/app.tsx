import { lazy, Suspense, useEffect, useState } from "react";
import { PopupActivity } from "@/entrypoints/popup/popup-activity";
import { PopupSyncButton } from "@/entrypoints/popup/popup-sync-button";
import { PopupTabs, type PopupTab } from "@/entrypoints/popup/popup-tabs";
import { Header } from "@/features/layout/header";
import { Layer } from "@/features/layout/layer";
import { LegalGate } from "@/features/legal/legal-gate";
import { NewYearFinalCountdown } from "@/features/new-year/new-year-final-countdown";
import { NewYearOverlay } from "@/features/new-year/new-year-overlay";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useNav, type Route } from "@/hooks/navigation-provider";
import { useResolvedTheme } from "@/hooks/use-theme";
import { useTextSize } from "@/hooks/use-text-size";
import { Skeleton } from "@/ui/skeleton";

const LibraryView = lazy(async () => ({ default: (await import("@/features/library/library-view")).LibraryView }));
const LibraryCategoriesView = lazy(async () => ({ default: (await import("@/features/library/library-categories-view")).LibraryCategoriesView }));
const PresenceDetailView = lazy(async () => ({ default: (await import("@/features/presence/presence-detail-view")).PresenceDetailView }));
const ConnectionView = lazy(async () => ({ default: (await import("@/features/diagnostics/connection-view")).ConnectionView }));
const OnboardingView = lazy(async () => ({ default: (await import("@/features/onboarding/onboarding-view")).OnboardingView }));

const SUPPORTED_ROUTES: Route["name"][] = ["presence", "library-categories", "connection"];

const PanelLoading = () => (
  <div aria-busy="true" className="flex flex-col gap-4 p-5">
    <Skeleton className="h-6 w-1/2" />
    <Skeleton className="h-24 w-full" />
    <Skeleton className="h-24 w-full" />
  </div>
);

const UnsupportedRoute = () => {
  const { pop } = useNav();

  useEffect(() => pop(), [pop]);

  return null;
};

export const PopupApp = () => (
  <LegalGate>
    <PopupContent />
  </LegalGate>
);

const PopupContent = () => {
  const { state } = useExtensionState();
  const { tab: storedTab, stack, setTab } = useNav();
  const theme = useResolvedTheme(state.settings.appearance);
  useTextSize(state.settings.textSize);
  const tab: PopupTab = storedTab === "store" ? "store" : "activity";
  const [visited, setVisited] = useState<Set<PopupTab>>(() => new Set([tab]));

  useEffect(() => {
    setVisited((current) => (current.has(tab) ? current : new Set(current).add(tab)));
  }, [tab]);

  const onboarding = state.ready && (!state.onboarding.onboardingCompleted || state.onboarding.devReplayOnboarding);

  if (onboarding) {
    return (
      <main className="scroll-thin h-full overflow-y-auto">
        <Suspense fallback={<PanelLoading />}>
          <OnboardingView theme={theme} />
        </Suspense>
      </main>
    );
  }

  return (
    <div className="relative isolate flex h-full flex-col overflow-hidden">
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <Layer tab="activity" active={stack.length === 0 && tab === "activity"}>
          <Header theme={theme} extra={<PopupSyncButton />} />
          <PopupActivity />
        </Layer>
        {visited.has("store") && (
          <Layer tab="store" active={stack.length === 0 && tab === "store"}>
            <Header theme={theme} extra={<PopupSyncButton />} />
            <Suspense fallback={<PanelLoading />}>
              <LibraryView />
            </Suspense>
          </Layer>
        )}
        {stack.map((route, depth) => (
          <Layer key={`${depth}:${JSON.stringify(route)}`} active={depth === stack.length - 1} className="animate-push">
            <Suspense fallback={<PanelLoading />}>
              {route.name === "presence" && <PresenceDetailView slug={route.slug} report={route.report} />}
              {route.name === "library-categories" && <LibraryCategoriesView />}
              {route.name === "connection" && <ConnectionView />}
              {!SUPPORTED_ROUTES.includes(route.name) && <UnsupportedRoute />}
            </Suspense>
          </Layer>
        ))}
      </main>
      <PopupTabs value={tab} onChange={setTab} />
      <NewYearOverlay />
      <NewYearFinalCountdown />
    </div>
  );
};