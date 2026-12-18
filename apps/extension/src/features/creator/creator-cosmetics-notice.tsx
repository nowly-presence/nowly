import { useEffect, useState } from "react";
import { useI18n } from "@/hooks/i18n-provider";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";

const SEEN_KEY = "creatorCosmeticsNoticeSeen";

export const CreatorCosmeticsNotice = () => {
  const { t } = useI18n();
  const [seen, setSeen] = useState<boolean | null>(null);

  useEffect(() => {
    void chrome.storage.local.get(SEEN_KEY).then((stored) => setSeen(stored[SEEN_KEY] === true));
  }, []);

  if (seen !== false) return null;

  const close = () => {
    setSeen(true);
    void chrome.storage.local.set({ [SEEN_KEY]: true });
  };

  return (
    <Sheet
      open
      onClose={close}
      closeLabel={t("action.close")}
      title={t("creatorNotice.title")}
      footer={
        <Button className="flex-1" onClick={close}>
          {t("creatorNotice.confirm")}
        </Button>
      }
    >
      <p className="text-body-sm text-muted">{t("creatorNotice.body")}</p>
    </Sheet>
  );
};