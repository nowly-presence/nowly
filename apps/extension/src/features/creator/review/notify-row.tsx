import { RiNotification3Line } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { useCreatorNotifyPref } from "@/hooks/use-creator-notify-pref";
import { Row } from "@/ui/row";
import { Switch } from "@/ui/switch";
import { useToast } from "@/ui/toast";

export const NotifyRow = () => {
  const { t } = useI18n();
  const { toast } = useToast();
  const { enabled, change } = useCreatorNotifyPref();

  return (
    <Row
      className="rounded-md bg-hover"
      leading={<RiNotification3Line className="size-4 text-muted" />}
      title={t("creator.submit.notifyTitle")}
      description={t("creator.submit.notifyHint")}
      trailing={
        <Switch
          size="sm"
          checked={enabled}
          label={t("creator.submit.notifyTitle")}
          onChange={(next) => void change(next).then((done) => !done && toast(t("creator.submit.notifyDenied"), "error"))}
        />
      }
    />
  );
};