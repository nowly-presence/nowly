import { useEffect, useState } from "react";
import { useI18n } from "@/hooks/i18n-provider";
import { FOLDER_NAME_MAX_LENGTH } from "@nowly/presence-creator/creator-draft";
import type { CreatorFolder } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { Input } from "@/ui/input";
import { Sheet } from "@/ui/sheet";

export const FolderSheet = ({ open, folder, onSave, onDelete, onClose }: {
  open: boolean;
  folder: CreatorFolder | null;
  onSave: (name: string) => void;
  onDelete: () => void;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [name, setName] = useState("");

  useEffect(() => {
    if (open) setName(folder?.name ?? "");
  }, [open, folder]);

  const save = () => {
    if (!name.trim()) return;

    onSave(name.trim());
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={folder ? t("creator.folders.sheetEdit") : t("creator.folders.sheetNew")}
      description={folder ? t("creator.folders.deleteHint") : undefined}
      closeLabel={t("action.close")}
      footer={
        <>
          {folder ? (
            <Button
              variant="danger"
              className="flex-1"
              onClick={() => {
                onDelete();
                onClose();
              }}
            >
              {t("creator.folders.delete")}
            </Button>
          ) : (
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              {t("action.cancel")}
            </Button>
          )}
          <Button className="flex-1" disabled={!name.trim()} onClick={save}>
            {t("action.save")}
          </Button>
        </>
      }
    >
      <Field label={t("creator.folders.name")}>
        <Input
          autoFocus
          value={name}
          maxLength={FOLDER_NAME_MAX_LENGTH}
          placeholder={t("creator.folders.namePlaceholder")}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") save();
          }}
        />
      </Field>
    </Sheet>
  );
};