import { CONTENT_REFUSAL_KEYS } from "@/shared/content-refusal";
import { CustomActivityArtwork } from "@/components/shared/custom-activity-artwork";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { sendMessage } from "@/lib/messages";
import { Group } from "@/ui/card";
import { Button } from "@/ui/button";
import { Row } from "@/ui/row";
import { Section } from "@/ui/section";
import { Switch } from "@/ui/switch";
import { useToast } from "@/ui/toast";
import type { CustomActivity } from "@/shared/types";
import { DotSeparator } from "@/ui/dot-separator";
import { CreatorDraftRows } from "@/features/activity/creator-draft-rows";
import { useHomeCreatorDrafts } from "@/hooks/use-home-creator-drafts";

export const CustomActivitiesSection = ({ detectedSlugs, now }: {
  detectedSlugs: Set<string>;
  now: number;
}) => {
  const drafts = useHomeCreatorDrafts();
  const { state, refresh } = useExtensionState();
  const { t } = useI18n();
  const { push, setTab } = useNav();
  const { toast } = useToast();
  const { activeId } = state.customActivities;
  const items = state.settings.showCustomActivitiesInActivity === false ? [] : state.customActivities.items;

  if (items.length === 0 && drafts.length === 0) return null;

  const open = (activity: CustomActivity) =>
    push({
      name: "custom-activity",
      id: activity.id
    });
  const toggle = async (id: string | null) => {
    const { refused } = await sendMessage("SET_CUSTOM_ACTIVITY_ACTIVE", { id });

    if (refused) toast(t(CONTENT_REFUSAL_KEYS[refused]), "error");

    await Promise.all([
      refresh.customActivities(),
      refresh.activity()
    ]);
  };

  return (
    <Section
      title={t("activity.customActivities")}
      action={
        <Button variant="link" onClick={() => setTab("creator")}>
          {t("activity.manageCustomActivities")}
        </Button>
      }
    >
      <Group>
        <CreatorDraftRows drafts={drafts} detectedSlugs={detectedSlugs} now={now} />
        {items.map((activity) => {
          const detectedHost = state.detection?.activityId === activity.id ? state.detection.host : undefined;
          const active = activeId === activity.id || Boolean(detectedHost);
          const lines = [activity.details, activity.state].filter(Boolean);

          return (
            <Row
              key={activity.id}
              onClick={() => open(activity)}
              leading={<CustomActivityArtwork source={activity} size={36} />}
              title={activity.name}
              description={
                lines.length > 0 ? (
                  <span className="flex min-w-0 items-center gap-1.5">
                    {lines.map((line, index) => (
                      <span key={index} className="flex min-w-0 items-center gap-1.5">
                        {index > 0 && <DotSeparator />}
                        <span className="truncate">{line}</span>
                      </span>
                    ))}
                  </span>
                ) : (
                  t("custom.list.noDetails")
                )
              }
              trailing={<Switch checked={active} label={t("custom.list.showOnDiscord")} onChange={(checked) => void toggle(checked ? activity.id : null)} />}
            />
          );
        })}
      </Group>
    </Section>
  );
};