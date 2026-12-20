import { useState } from "react";
import type { CreateTabActivities } from "@/components/shared/create-tab-slot";
import { CustomActivityDropOverlay } from "@/features/custom-activity/drop-overlay";
import { CustomActivityRow } from "@/features/custom-activity/row";
import type { CustomActivityTemplateId } from "@/features/custom-activity/templates";
import { CustomActivityTemplatesSheet } from "@/features/custom-activity/templates-sheet";
import { useCustomActivityActions } from "@/features/custom-activity/use-actions";
import { useCustomActivityShare } from "@/features/custom-activity/use-share";
import { useFileDrop } from "@/features/custom-activity/use-file-drop";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useNav } from "@/hooks/navigation-provider";
import { CUSTOM_ACTIVITIES_MAX } from "@/shared/custom-activity";

export const useActivitiesTab = (): CreateTabActivities => {
  const { state } = useExtensionState();
  const { push, tab, stack } = useNav();
  const actions = useCustomActivityActions();
  const { items, activeId } = state.customActivities;
  const [templatesOpen, setTemplatesOpen] = useState(false);

  const open = (id: string | null, template?: CustomActivityTemplateId | `duplicate:${string}`) =>
    push({
      name: "custom-activity",
      id,
      template
    });

  const share = useCustomActivityShare((activity) => open(activity.id));
  const dragging = useFileDrop(
    (files) => void share.importFiles(files),
    state.ready && tab === "creator" && stack.length === 0 && !templatesOpen && !share.importing
  );

  const rows = items.map((activity) => (
    <CustomActivityRow
      key={activity.id}
      activity={activity}
      active={activity.id === activeId}
      detectedHost={state.detection?.activityId === activity.id ? state.detection.host : undefined}
      paused={state.settings.presencePaused === true}
      onOpen={() => open(activity.id)}
      onToggle={(checked) => void actions.setActive(checked ? activity.id : null)}
    />
  ));

  return {
    ready: state.ready,
    count: items.length,
    canCreate: items.length < CUSTOM_ACTIVITIES_MAX,
    rows,
    onNew: () => setTemplatesOpen(true),
    onImport: (file) => void share.importFiles([file]),
    overlays: (
      <>
        {dragging && <CustomActivityDropOverlay />}
        <CustomActivityTemplatesSheet
          open={templatesOpen}
          onClose={() => setTemplatesOpen(false)}
          onPick={(template) => {
            setTemplatesOpen(false);
            open(null, template ?? undefined);
          }}
          activities={items}
          onDuplicate={(activity) => {
            setTemplatesOpen(false);
            open(null, `duplicate:${activity.id}`);
          }}
        />
      </>
    )
  };
};