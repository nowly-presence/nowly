"use client";

import { Frame } from "@/features/shell/components/frame";
import { PageHeader } from "@/features/shell/components/page-header";
import { deleteBlock, fetchBlocks, liftBlock, reactivateBlock, type AdminBlock } from "@/features/staff/blocks/api";
import { BlockDialog } from "@/features/staff/blocks/block-dialog";
import { BlockRow } from "@/features/staff/blocks/block-row";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, Button } from "@nowly/ui";
import { RiAddLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

type Confirm = {
  kind: "lift" | "reactivate" | "delete";
  block: AdminBlock;
};

export const BlocksPage = () => {
  const t = useTranslations("staff");
  const [blocks, setBlocks] = useState<AdminBlock[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<{
    block: AdminBlock | null;
  } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const load = useCallback(() => {
    fetchBlocks()
      .then((list) => {
        setBlocks(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const onConfirm = (): void => {
    if (!confirm) return;

    const { kind, block } = confirm;
    const action = kind === "delete" ? deleteBlock : kind === "lift" ? liftBlock : reactivateBlock;
    setConfirm(null);
    setBusy(true);
    action(block.id)
      .then(load)
      .catch(() => setFailed(true))
      .finally(() => setBusy(false));
  };

  return (
    <>
      <PageHeader title={t("blocks-title")} description={t("blocks-description")}>
        <Button onClick={() => setDialog({ block: null })}>
          <RiAddLine />
          {t("blocks-create")}
        </Button>
      </PageHeader>
      <div className="flex max-w-3xl flex-col gap-4">
        {failed ? <p className="text-sm text-destructive">{t("error")}</p> : null}
        {!blocks && !failed ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
        {blocks ? (
          <Frame title={t("blocks-list-title", { count: blocks.length })} description={t("blocks-list-description")} padded={false}>
            {blocks.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t("blocks-empty")}</p> : null}
            {blocks.map((block) => (
              <BlockRow
                key={block.id}
                block={block}
                busy={busy}
                onEdit={() => setDialog({ block })}
                onToggle={() =>
                  setConfirm({
                    kind: block.status === "active" ? "lift" : "reactivate",
                    block
                  })
                }
                onDelete={() =>
                  setConfirm({
                    kind: "delete",
                    block
                  })
                }
              />
            ))}
          </Frame>
        ) : null}
      </div>
      {dialog ? (
        <BlockDialog
          block={dialog.block}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null);
            load();
          }}
        />
      ) : null}
      <AlertDialog open={confirm !== null} onOpenChange={(open) => (!open ? setConfirm(null) : undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm ? t(`blocks-${confirm.kind}-title`) : ""}</AlertDialogTitle>
            <AlertDialogDescription>{confirm ? t(`blocks-${confirm.kind}-description`) : ""}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("peek-cancel")}</AlertDialogCancel>
            <AlertDialogAction variant={confirm?.kind === "delete" ? "destructive" : "default"} onClick={onConfirm}>
              {confirm ? t(`blocks-${confirm.kind}-confirm`) : ""}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};