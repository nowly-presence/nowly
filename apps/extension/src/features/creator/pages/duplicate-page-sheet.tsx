import { useEffect, useState } from "react";
import { useI18n } from "@/hooks/i18n-provider";
import type { CreatorPage } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { Input } from "@/ui/input";
import { Sheet } from "@/ui/sheet";

const PAGE_NAME_MAX_LENGTH = 40;

export const DuplicatePageSheet = ({ page, onConfirm, onClose }: {
  page: CreatorPage | null;
  onConfirm: (name: string) => void;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [name, setName] = useState("");

  useEffect(() => {
    if (page) setName(t("creator.pages.copyName", { name: page.name }).slice(0, PAGE_NAME_MAX_LENGTH));
  }, [page, t]);

  const confirm = () => {
    if (name.trim()) onConfirm(name.trim());
  };

  return (
    <Sheet
      open={page !== null}
      onClose={onClose}
      title={t("creator.pages.duplicateTitle")}
      closeLabel={t("action.close")}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {t("action.cancel")}
          </Button>
          <Button className="flex-1" disabled={!name.trim()} onClick={confirm}>
            {t("creator.pages.duplicateAction")}
          </Button>
        </>
      }
    >
      <Field label={t("creator.page.name")}>
        <Input
          autoFocus
          value={name}
          maxLength={PAGE_NAME_MAX_LENGTH}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") confirm();
          }}
        />
      </Field>
    </Sheet>
  );
};