"use client";

import { createBlock, updateBlock, type AdminBlock, type ApiFailure } from "@/features/staff/blocks/api";
import { draftOf, EMPTY_DRAFT, inputOf, invalidVersions, isDraftValid, reachesLegacy, type BlockDraft } from "@/features/staff/blocks/block-draft";
import { EXTENSION_BLOCK_MAX_VERSIONS, EXTENSION_BLOCK_MESSAGE_MAX_LENGTH, EXTENSION_BLOCK_MIN_VERSION, type ExtensionStore } from "@nowly/shared/extension-blocks";
import { Alert, AlertDescription, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, FieldDescription, FieldLabel, Input, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, Spinner, Textarea } from "@nowly/ui";
import { RiAlertLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";

const STORES: readonly (ExtensionStore | "both")[] = ["both", "chrome", "firefox"];

export const BlockDialog = ({ block, onSaved, onClose }: {
  block: AdminBlock | null;
  onSaved: () => void;
  onClose: () => void;
}) => {
  const t = useTranslations("staff");
  const [draft, setDraft] = useState<BlockDraft>(() => (block ? draftOf(block) : EMPTY_DRAFT));
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const invalid = invalidVersions(draft);
  const stores = STORES.map((value) => ({
    value,
    label: t(`blocks-store-${value}`)
  }));

  const patch = (value: Partial<BlockDraft>): void => {
    setFailure(null);
    setDraft((current) => ({ ...current, ...value }));
  };

  const onSave = (): void => {
    setBusy(true);
    setFailure(null);
    const input = inputOf(draft, block);
    (block ? updateBlock(block.id, input) : createBlock(input)).then(onSaved).catch((error: ApiFailure) => {
      setFailure(error?.issues?.[0]?.message ?? t("error"));
      setBusy(false);
    });
  };

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] gap-4 overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{block ? t("blocks-edit-title") : t("blocks-create-title")}</DialogTitle>
          <DialogDescription>{t("blocks-dialog-description", { version: EXTENSION_BLOCK_MIN_VERSION })}</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel>{t("blocks-field-versions")}</FieldLabel>
          <Input value={draft.versions} placeholder="2.6.1, 2.6.2" onChange={(event) => patch({ versions: event.target.value })} />
          <FieldDescription>{t("blocks-field-versions-hint", { max: EXTENSION_BLOCK_MAX_VERSIONS })}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel>{t("blocks-field-below")}</FieldLabel>
          <Input value={draft.below} placeholder="2.6.5" onChange={(event) => patch({ below: event.target.value })} />
          <FieldDescription>{t("blocks-field-below-hint")}</FieldDescription>
        </Field>
        {invalid.length > 0 ? <p className="text-xs text-destructive">{t("blocks-invalid-versions", { versions: invalid.join(", ") })}</p> : null}
        {reachesLegacy(draft) ? (
          <Alert>
            <RiAlertLine />
            <AlertDescription>{t("blocks-legacy-warning", { version: EXTENSION_BLOCK_MIN_VERSION })}</AlertDescription>
          </Alert>
        ) : null}
        <Field>
          <FieldLabel>{t("blocks-field-store")}</FieldLabel>
          <Select items={stores} value={draft.store} onValueChange={(next) => next && patch({ store: next as BlockDraft["store"] })}>
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectGroup>
                {stores.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>{t("blocks-field-message")}</FieldLabel>
          <Textarea value={draft.english} maxLength={EXTENSION_BLOCK_MESSAGE_MAX_LENGTH} onChange={(event) => patch({ english: event.target.value })} />
          <FieldDescription>{t("blocks-field-message-hint")}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel>{t("blocks-field-note")}</FieldLabel>
          <Textarea value={draft.note} maxLength={2000} onChange={(event) => patch({ note: event.target.value })} />
          <FieldDescription>{t("blocks-field-note-hint")}</FieldDescription>
        </Field>
        <DialogFooter>
          {failure ? <span className="mr-auto self-center text-xs text-destructive">{failure}</span> : null}
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {t("peek-cancel")}
          </Button>
          <Button disabled={busy || !isDraftValid(draft)} onClick={onSave}>
            {busy ? <Spinner /> : null}
            {t("blocks-save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};