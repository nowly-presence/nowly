import { useEffect, useState } from "react";
import { PopupActivity } from "@/entrypoints/popup/popup-activity";
import { PopupSyncButton } from "@/entrypoints/popup/popup-sync-button";
import { PopupTabs, type PopupTab } from "@/entrypoints/popup/popup-tabs";
import { ConnectionView } from "@/features/diagnostics/connection-view";
import { Header } from "@/features/layout/header";
import { LibraryCategoriesView } from "@/features/library/categories-view";
import { LibraryView } from "@/features/library/view";
import { OnboardingView } from "@/features/onboarding/view";
import { PresenceDetailView } from "@/features/presence/detail-view";
import { Layer } from "@/features/layout/layer";
import { LegalGate } from "@/features/legal/gate";
import { NewYearFinalCountdown } from "@/features/new-year/new-year-final-countdown";
import { NewYearOverlay } from "@/features/new-year/new-year-overlay";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useNav, type Route } from "@/hooks/navigation-provider";
import { useResolvedTheme } from "@/hooks/use-theme";
import { useTextSize } from "@/hooks/use-text-size";

const PopupRoute = ({ route }: {
  route: Route;
}) => {
  switch (route.name) {
    case "presence":
      return <PresenceDetailView slug={route.slug} report={route.report} />;
    case "library-categories":
      return <LibraryCategoriesView />;
    case "connection":
      return <ConnectionView />;
    default:
      return <UnsupportedRoute />;
  }
};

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
        <OnboardingView theme={theme} />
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
            <LibraryView />
          </Layer>
        )}
        {stack.map((route, depth) => (
          <Layer key={`${depth}:${JSON.stringify(route)}`} active={depth === stack.length - 1} className="animate-push">
            <PopupRoute route={route} />
          </Layer>
        ))}
      </main>
      <PopupTabs value={tab} onChange={setTab} />
      <NewYearOverlay />
      <NewYearFinalCountdown />
    </div>
  );
};