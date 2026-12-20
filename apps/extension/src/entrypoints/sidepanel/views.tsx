import { ActivityView } from "@/features/activity/view";
import { AdventView } from "@/features/advent/view";
import { AnnouncementsDetailView } from "@/features/announcements/detail-view";
import { AnnouncementsView } from "@/features/announcements/view";
import { CreateTab } from "@/entrypoints/sidepanel/create-tab";
import { CreatorView } from "@/features/creator/view";
import { CustomActivityEditorView } from "@/features/custom-activity/editor-view";
import { ConnectionView } from "@/features/diagnostics/connection-view";
import { DiscordIpcView } from "@/features/discord-ipc/view";
import { LibraryCategoriesView } from "@/features/library/categories-view";
import { LibraryView } from "@/features/library/view";
import { LockerView } from "@/features/locker/view";
import { PresenceDetailView } from "@/features/presence/detail-view";
import { RecapView } from "@/features/recap/view";
import { ReportChatView } from "@/features/reports/chat-view";
import { RuntimeLogsView } from "@/features/runtime-logs/view";
import { SettingsView } from "@/features/settings/view";
import type { Route, Tab } from "@/hooks/navigation-provider";
import type { SeasonTab } from "@/shared/season-tab";

export const TabView = ({ tab, season }: {
  tab: Tab;
  season: SeasonTab | null;
}) => {
  switch (tab) {
    case "activity":
      return <ActivityView />;
    case "announcements":
      return <AnnouncementsView />;
    case "store":
      return <LibraryView />;
    case "creator":
      return <CreateTab />;
    case "settings":
      return <SettingsView />;
    case "advent":
      return season === "calendar" ? <AdventView /> : <LockerView />;
  }
};

export const RouteView = ({ route, onClose }: {
  route: Route;
  onClose: () => void;
}) => {
  switch (route.name) {
    case "presence":
      return <PresenceDetailView slug={route.slug} report={route.report} />;
    case "announcement":
      return <AnnouncementsDetailView id={route.id} />;
    case "connection":
      return <ConnectionView />;
    case "logs":
      return <RuntimeLogsView />;
    case "custom-activity":
      return <CustomActivityEditorView id={route.id} template={route.template} seed={route.seed} />;
    case "discord-ipc":
      return <DiscordIpcView />;
    case "creator":
      return <CreatorView presenceSlug={route.presenceSlug} draftId={route.draftId} step={route.step} seed={route.seed} />;
    case "report":
      return <ReportChatView id={route.id} />;
    case "library-categories":
      return <LibraryCategoriesView />;
    case "locker":
      return <LockerView onBack={onClose} />;
    case "recap":
      return <RecapView onClose={onClose} />;
  }
};