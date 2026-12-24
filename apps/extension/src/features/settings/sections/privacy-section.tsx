import { exportDeviceData } from "@/features/settings/export-device-data";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { Button } from "@/ui/button";
import { Group } from "@/ui/card";
import { Row, SwitchRow } from "@/ui/row";
import { Section } from "@/ui/section";
import { Sheet } from "@/ui/sheet";
import { useToast } from "@/ui/toast";
import { RiBarChartBoxLine, RiDeleteBinLine, RiDownload2Line, RiFileDownloadLine } from "@remixicon/react";
import { useState } from "react";
import { SettingsIcon } from "@/features/settings/icon";

const ICON_CLASS = "size-[18px] text-muted";

export const PrivacySection = () => {
  const { state, refresh } = useExtensionState();
  const { t } = useI18n();
  const { toast } = useToast();
  const [busy, setBusy] = useState<"export" | "delete" | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const setConsent = async (granted: boolean) => {
    await sendMessage("SET_ANALYTICS_CONSENT", { granted });
    await refresh.consent();
  };

  const exportData = async () => {
    setBusy("export");
    const ok = await exportDeviceData(Object.keys(state.presences));
    setBusy(null);
    toast(ok ? t("toast.exported") : t("error.generic"), ok ? "success" : "error");
  };

  const deleteData = async () => {
    setBusy("delete");
    const result = await sendMessage("DELETE_DEVICE_DATA");
    setBusy(null);
    setDeleteOpen(false);
    toast(result.ok ? t("toast.deleted") : t("error.generic"), result.ok ? "success" : "error");
  };

  return (
    <Section title={t("settings.privacy")}>
      <Group>
        <SwitchRow
          align="start"
          leading={<SettingsIcon icon={<RiBarChartBoxLine className={ICON_CLASS} />} />}
          title={t("settings.analytics")}
          description={
            <span className="flex flex-col gap-1.5">
              <span>{t("settings.analyticsHint")}</span>
              <span>{t("settings.analyticsRecapNote")}</span>
            </span>
          }
          checked={state.analyticsConsent}
          label={t("settings.analytics")}
          onChange={(checked) => void setConsent(checked)}
        />

        <Row
          leading={<SettingsIcon icon={<RiFileDownloadLine className={ICON_CLASS} />} />}
          title={t("settings.export")}
          description={t("settings.exportHint")}
          trailing={
            <Button size="sm" variant="secondary" loading={busy === "export"} icon={<RiDownload2Line />} onClick={() => void exportData()}>
              {t("action.export")}
            </Button>
          }
        />

        <Row
          leading={<SettingsIcon icon={<RiDeleteBinLine className="size-[18px] text-danger" />} />}
          title={t("settings.delete")}
          description={t("settings.deleteHint")}
          trailing={
            <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>
              {t("action.delete")}
            </Button>
          }
        />
      </Group>

      <Sheet
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={t("settings.deleteTitle")}
        description={t("settings.deleteDescription")}
        closeLabel={t("action.close")}
        footer={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setDeleteOpen(false)}>
              {t("action.cancel")}
            </Button>
            <Button variant="destructive" className="flex-1" loading={busy === "delete"} onClick={() => void deleteData()}>
              {t("action.delete")}
            </Button>
          </>
        }
      />
    </Section>
  );
};