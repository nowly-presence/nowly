"use client";

import { Frame } from "@/features/shell/components/frame";
import { PageHeader } from "@/features/shell/components/page-header";
import { deleteCode, fetchCodes, updateCode, type AdminRedeemCode } from "@/features/staff/redeem-codes/api";
import { FingerprintCard } from "@/features/staff/redeem-codes/fingerprint-card";
import { CodeRevealDialog } from "@/features/staff/redeem-codes/code-reveal-dialog";
import { RedeemCodeDialog } from "@/features/staff/redeem-codes/redeem-code-dialog";
import { RedeemCodeRow } from "@/features/staff/redeem-codes/redeem-code-row";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, Button } from "@nowly/ui";
import { RiAddLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

export const RedeemCodesPage = () => {
  const t = useTranslations("staff");
  const [codes, setCodes] = useState<AdminRedeemCode[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [revealed, setRevealed] = useState<string | null>(null);
  const [removing, setRemoving] = useState<AdminRedeemCode | null>(null);

  const load = useCallback(() => {
    fetchCodes()
      .then((list) => {
        setCodes(list);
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

  const onDelete = (): void => {
    if (!removing) return;

    const { id } = removing;
    setRemoving(null);
    run(deleteCode(id));
  };

  return (
    <>
      <PageHeader title={t("redeem-title")} description={t("redeem-description")}>
        <Button onClick={() => setCreating(true)}>
          <RiAddLine />
          {t("redeem-create")}
        </Button>
      </PageHeader>
      <div className="flex max-w-3xl flex-col gap-4">
        <FingerprintCard />
        {failed ? <p className="text-sm text-destructive">{t("error")}</p> : null}
        {!codes && !failed ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
        {codes ? (
          <Frame title={t("redeem-list-title", { count: codes.length })} description={t("redeem-list-description")} padded={false}>
            {codes.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t("redeem-empty")}</p> : null}
            {codes.map((code) => (
              <RedeemCodeRow
                key={code.id}
                code={code}
                busy={busy}
                onToggle={() => run(updateCode(code.id, { disabled: !code.disabledAt }))}
                onDelete={() => setRemoving(code)}
              />
            ))}
          </Frame>
        ) : null}
      </div>
      {creating ? (
        <RedeemCodeDialog
          onClose={() => setCreating(false)}
          onCreated={(code) => {
            setCreating(false);
            setRevealed(code);
            load();
          }}
        />
      ) : null}
      {revealed ? <CodeRevealDialog code={revealed} onClose={() => setRevealed(null)} /> : null}
      <AlertDialog open={removing !== null} onOpenChange={(open) => (!open ? setRemoving(null) : undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("redeem-delete-title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("redeem-delete-description")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("peek-cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onDelete}>
              {t("redeem-delete-confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};