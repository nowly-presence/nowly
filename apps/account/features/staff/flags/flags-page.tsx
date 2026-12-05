"use client";

import { Frame } from "@/features/shell/components/frame";
import { PageHeader } from "@/features/shell/components/page-header";
import { createFlag, deleteFlag, fetchFlags, publishFlag, updateFlag } from "@/features/staff/flags/api";
import { FlagRow } from "@/features/staff/flags/flag-row";
import { FEATURE_FLAG_MIN_VERSION, type FeatureFlag } from "@nowly/shared/feature-flags";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, Button, Input } from "@nowly/ui";
import { RiAddLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

export const FlagsPage = () => {
  const t = useTranslations("staff");
  const [flags, setFlags] = useState<FeatureFlag[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [removing, setRemoving] = useState<FeatureFlag | null>(null);

  const load = useCallback(() => {
    fetchFlags()
      .then((list) => {
        setFlags(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const run = (action: Promise<unknown>): void => {
    setBusy(true);
    action
      .then(load)
      .catch(() => setFailed(true))
      .finally(() => setBusy(false));
  };

  const onCreate = (): void => {
    run(
      createFlag({
        label,
        note,
        percent: 0
      }).then(() => {
        setLabel("");
        setNote("");
      })
    );
  };

  const onDelete = (): void => {
    if (!removing) return;

    const { id } = removing;
    setRemoving(null);
    run(deleteFlag(id));
  };

  return (
    <>
      <PageHeader title={t("flags-title")} description={t("flags-description", { version: FEATURE_FLAG_MIN_VERSION })} />
      <div className="flex max-w-3xl flex-col gap-4">
        {failed ? <p className="text-sm text-destructive">{t("error")}</p> : null}
        <Frame title={t("flags-create")} description={t("flags-create-description")}>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input value={label} maxLength={80} placeholder={t("flags-label")} onChange={(event) => setLabel(event.target.value)} />
            <Input value={note} maxLength={500} placeholder={t("flags-note")} onChange={(event) => setNote(event.target.value)} />
            <Button disabled={busy || label.trim() === ""} onClick={onCreate}>
              <RiAddLine />
              {t("flags-add")}
            </Button>
          </div>
        </Frame>
        {!flags && !failed ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
        {flags ? (
          <Frame title={t("flags-list-title", { count: flags.length })} description={t("flags-list-description")} padded={false}>
            {flags.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t("flags-empty")}</p> : null}
            {flags.map((flag) => (
              <FlagRow
                key={`${flag.id}:${flag.percent}:${flag.publishedAt}`}
                flag={flag}
                busy={busy}
                onSave={(percent) =>
                  run(
                    updateFlag(flag.id, {
                      label: flag.label,
                      note: flag.note,
                      percent
                    })
                  )
                }
                onPublish={() => run(publishFlag(flag.id))}
                onDelete={() => setRemoving(flag)}
              />
            ))}
          </Frame>
        ) : null}
      </div>
      <AlertDialog open={removing !== null} onOpenChange={(open) => (!open ? setRemoving(null) : undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("flags-delete-title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("flags-delete-description")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("peek-cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onDelete}>
              {t("flags-delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};