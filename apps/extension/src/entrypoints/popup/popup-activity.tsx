import { ScreenBody, ScreenTitle } from "@/components/shared/screen";
import { CurrentTabSection } from "@/features/activity/current-tab-section";
import { InstalledPresencesSection } from "@/features/activity/installed-presences-section";
import { LiveActivitySection } from "@/features/activity/live-activity-section";
import { QueuedActivitiesSection } from "@/features/activity/queued-activities-section";
import { useActivityOverview } from "@/features/activity/use-activity-overview";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { isCreatorPresence } from "@/shared/creator/creator-presence";
import { Skeleton } from "@/ui/skeleton";

export const PopupActivity = () => {
  const { state } = useExtensionState();
  const { t } = useI18n();
  const { now, detectedSlugs, sortedPresences, otherActivities } = useActivityOverview();

  if (!state.ready) {
    return (
      <ScreenBody>
        <Skeleton className="h-40 rounded-lg" />
        <Skeleton className="h-48" />
      </ScreenBody>
    );
  }

  return (
    <ScreenBody>
      <ScreenTitle title={t("activity.pageTitle")} subtitle={t("activity.pageDescription")} />
      <LiveActivitySection hasPresences={sortedPresences.length > 0} />
      <CurrentTabSection />
      <QueuedActivitiesSection activities={otherActivities} />
      <InstalledPresencesSection
        presences={sortedPresences.filter(([, stored]) => !isCreatorPresence(stored) || Boolean(stored.creator.submissionId))}
        detectedSlugs={detectedSlugs}
        now={now}
        allowCustomCreation={false}
      />
    </ScreenBody>
  );
};