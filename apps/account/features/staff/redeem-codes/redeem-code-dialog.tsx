"use client";

import { fetchCosmeticItems, type AdminCosmeticItem } from "@/features/staff/cosmetics/api";
import { createCode, type ApiFailure } from "@/features/staff/redeem-codes/api";
import { toIso } from "@/features/staff/redeem-codes/code-status";
import { REDEEM_CODE_MAX_USES } from "@nowly/shared/redeem-codes";
import { Button, Checkbox, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, FieldDescription, FieldLabel, Input, Spinner } from "@nowly/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const ERROR_KEYS: Record<string, string> = {
  CODE_TAKEN: "redeem-error-taken",
  REDEEM_UNAVAILABLE: "redeem-error-unavailable",
  UNKNOWN_ITEM: "redeem-error-item"
};

export const RedeemCodeDialog = ({ onCreated, onClose }: {
  onCreated: (code: string) => void;
  onClose: () => void;
}) => {
  const t = useTranslations("staff");
  const [items, setItems] = useState<AdminCosmeticItem[] | null>(null);
  const [label, setLabel] = useState("");
  const [code, setCode] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const max = maxUses ? Number(maxUses) : null;
  const maxValid = max === null || (Number.isInteger(max) && max >= 1 && max <= REDEEM_CODE_MAX_USES);
  const windowValid = !startsAt || !expiresAt || new Date(startsAt) < new Date(expiresAt);

  useEffect(() => {
    fetchCosmeticItems()
      .then(({ items: list }) => setItems(list.filter((item) => !item.retiredAt)))
      .catch(() => setFailure(t("error")));
  }, [t]);

  const toggle = (id: string): void => setPicked((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  const onSave = (): void => {
    setBusy(true);
    setFailure(null);
    createCode({
      code: code.trim() || undefined,
      label: label.trim(),
      maxUses: max,
      startsAt: toIso(startsAt),
      expiresAt: toIso(expiresAt),
      itemIds: picked
    })
      .then((result) => onCreated(result.code))
      .catch((error: ApiFailure) => {
        setFailure(ERROR_KEYS[error?.error] ? t(ERROR_KEYS[error.error]) : (error?.issues?.[0]?.message ?? t("error")));
        setBusy(false);
      });
  };

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] gap-4 overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("redeem-create-title")}</DialogTitle>
          <DialogDescription>{t("redeem-dialog-description")}</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel>{t("redeem-field-label")}</FieldLabel>
          <Input value={label} maxLength={120} onChange={(event) => setLabel(event.target.value)} />
          <FieldDescription>{t("redeem-field-label-hint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel>{t("redeem-field-code")}</FieldLabel>
          <Input value={code} maxLength={80} spellCheck={false} placeholder="XXXX-XXXX-XXXX-XXXX" onChange={(event) => setCode(event.target.value)} />
          <FieldDescription>{t("redeem-field-code-hint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel>{t("redeem-field-max")}</FieldLabel>
          <Input type="number" min={1} max={REDEEM_CODE_MAX_USES} value={maxUses} onChange={(event) => setMaxUses(event.target.value)} />
          <FieldDescription>{t("redeem-field-max-hint")}</FieldDescription>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel>{t("redeem-field-starts")}</FieldLabel>
            <Input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel>{t("redeem-field-ends")}</FieldLabel>
            <Input type="datetime-local" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
          </Field>
        </div>
        {windowValid ? null : <p className="text-xs text-destructive">{t("redeem-error-window")}</p>}
        <Field>
          <FieldLabel>{t("redeem-field-items")}</FieldLabel>
          <FieldDescription>{t("redeem-field-items-hint")}</FieldDescription>
          <div className="flex max-h-56 flex-col overflow-y-auto rounded-md border">
            {!items ? <p className="p-3 text-sm text-muted-foreground">{t("loading")}</p> : null}
            {items?.length === 0 ? <p className="p-3 text-sm text-muted-foreground">{t("redeem-no-items")}</p> : null}
            {items?.map((item) => (
              <label key={item.id} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-muted/50">
                <Checkbox checked={picked.includes(item.id)} onCheckedChange={() => toggle(item.id)} />
                <span className="min-w-0 flex-1 truncate">{item.name.en ?? item.slug}</span>
                <span className="font-mono text-xs text-muted-foreground">{item.slug}</span>
              </label>
            ))}
          </div>
        </Field>
        <DialogFooter>
          {failure ? <span className="mr-auto self-center text-xs text-destructive">{failure}</span> : null}
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {t("peek-cancel")}
          </Button>
          <Button disabled={busy || picked.length === 0 || !maxValid || !windowValid} onClick={onSave}>
            {busy ? <Spinner /> : null}
            {t("redeem-save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};