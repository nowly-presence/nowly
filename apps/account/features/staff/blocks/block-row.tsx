"use client";

import type { AdminBlock } from "@/features/staff/blocks/api";
import { Badge, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@nowly/ui";
import { RiAlertLine, RiDeleteBinLine, RiEditLine, RiLockUnlockLine, RiMoreLine, RiPlayLine } from "@nowly/ui/icons";
import { useFormatter, useTranslations } from "next-intl";

type Props = {
  block: AdminBlock;
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
};

export const BlockRow = ({ block, busy, onEdit, onToggle, onDelete }: Props) => {
  const t = useTranslations("staff");
  const format = useFormatter();
  const active = block.status === "active";
  const target = [
    block.versions.length > 0 ? t("blocks-target-versions", { versions: block.versions.join(", ") }) : null,
    block.below ? t("blocks-target-below", { version: block.below }) : null
  ].filter(Boolean);

  return (
    <div className="flex items-start justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
          <Badge variant={active ? "destructive" : "outline"}>{t(`blocks-status-${block.status}`)}</Badge>
          <span className="break-words">{target.join(" / ")}</span>
          <Badge variant="outline">{t(`blocks-store-${block.store ?? "both"}`)}</Badge>
        </p>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{block.message.en}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {[
            format.dateTime(new Date(block.createdAt), {
              dateStyle: "medium",
              timeStyle: "short"
            }),
            block.createdBy
          ]
            .filter(Boolean)
            .join(" / ")}
        </p>
        {block.warning ? (
          <p className="mt-1 flex items-start gap-1.5 text-xs text-muted-foreground">
            <RiAlertLine className="mt-0.5 size-3.5 shrink-0" />
            {t("blocks-legacy-warning-short")}
          </p>
        ) : null}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label={t("blocks-actions")} disabled={busy} />}>
          <RiMoreLine className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onClick={onEdit}>
            <RiEditLine />
            {t("blocks-edit")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onToggle}>
            {active ? <RiLockUnlockLine /> : <RiPlayLine />}
            {active ? t("blocks-lift") : t("blocks-reactivate")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <RiDeleteBinLine />
            {t("blocks-delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};