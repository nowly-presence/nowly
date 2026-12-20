import { ActivityView } from "@/features/activity/activity-view";
import { AdventView } from "@/features/advent/advent-view";
import { AiBuilderView } from "@/features/ai-builder/view";
import { AnnouncementsDetailView } from "@/features/announcements/announcements-detail-view";
import { AnnouncementsView } from "@/features/announcements/announcements-view";
import { CreatorTab } from "@/features/creator/creator-tab";
import { CreatorView } from "@/features/creator/creator-view";
import { CustomActivityEditorView } from "@/features/custom-activity/custom-activity-editor-view";
import { CustomActivityView } from "@/features/custom-activity/custom-activity-view";
import { ConnectionView } from "@/features/diagnostics/connection-view";
import { DiscordIpcView } from "@/features/discord-ipc/discord-ipc-view";
import { LibraryCategoriesView } from "@/features/library/library-categories-view";
import { LibraryView } from "@/features/library/library-view";
import { LockerView } from "@/features/locker/locker-view";
import { PresenceDetailView } from "@/features/presence/presence-detail-view";
import { RecapView } from "@/features/recap/recap-view";
import { ReportChatView } from "@/features/reports/report-chat-view";
import { RuntimeLogsView } from "@/features/runtime-logs/runtime-logs-view";
import { SettingsView } from "@/features/settings/settings-view";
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
    case "custom":
      return <CustomActivityView />;
    case "creator":
      return <CreatorTab />;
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
    case "ai-builder":
      return <AiBuilderView />;
  }
};