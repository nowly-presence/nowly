import { RiTimeLine } from "@remixicon/react";
import { DEFAULT_SCHEDULE, ScheduleEditor } from "@/components/shared/schedule-editor";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { SettingsIcon } from "@/features/settings/icon";
import { SwitchRow } from "@/ui/row";

const ICON_CLASS = "size-[18px] text-muted";

export const ScheduleRows = () => {
  const { state, updateSettings } = useExtensionState();
  const { t } = useI18n();
  const { scheduleEnabled, globalSchedule } = state.settings;

  return (
    <>
      <SwitchRow
        leading={<SettingsIcon icon={<RiTimeLine className={ICON_CLASS} />} />}
        title={t("settings.scheduleToggle")}
        description={t("settings.scheduleHint")}
        checked={scheduleEnabled === true}
        label={t("settings.scheduleToggle")}
        onChange={(checked) =>
          void updateSettings({
            scheduleEnabled: checked,
            ...(checked && !globalSchedule ? { globalSchedule: DEFAULT_SCHEDULE } : {})
          })
        }
      />
      {scheduleEnabled === true && (
        <div className="px-4 py-3">
          <ScheduleEditor value={globalSchedule ?? DEFAULT_SCHEDULE} onChange={(schedule) => void updateSettings({ globalSchedule: schedule })} />
        </div>
      )}
    </>
  );
};