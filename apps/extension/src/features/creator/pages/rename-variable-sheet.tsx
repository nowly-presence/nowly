import { useEffect, useState } from "react";
import { useI18n } from "@/hooks/i18n-provider";
import { toIdentifier } from "@nowly/presence-creator/creator-draft";
import type { CreatorVariable } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { Input } from "@/ui/input";
import { Sheet } from "@/ui/sheet";
import { VariableLocationsField } from "@/features/creator/pages/variable-locations-field";

export const RenameVariableSheet = ({ variable, onClose, onSave }: {
  variable: CreatorVariable | null;
  onClose: () => void;
  onSave: (id: string, name: string, selector: string | null) => void;
}) => {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [selector, setSelector] = useState<string | null>(null);
  const identifier = toIdentifier(name);

  useEffect(() => {
    if (!variable) return;

    setName(variable.name);
    setSelector(variable.source.kind === "element" ? variable.source.selector : null);
  }, [variable]);

  return (
    <Sheet
      open={variable !== null}
      onClose={onClose}
      title={t("creator.derive.edit", { name: variable?.name ?? "" })}
      closeLabel={t("action.close")}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {t("action.cancel")}
          </Button>
          <Button className="flex-1" disabled={!identifier} onClick={() => variable && onSave(variable.id, identifier, selector)}>
            {t("action.save")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <Field
          label={t("creator.variables.name")}
          hint={
            identifier
              ? t("creator.variables.nameHint", { token: `{${identifier}}` })
              : t("creator.variables.nameEmpty")
          }
        >
          <Input autoFocus value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        {selector !== null && <VariableLocationsField selector={selector} onChange={setSelector} />}
      </div>
    </Sheet>
  );
};