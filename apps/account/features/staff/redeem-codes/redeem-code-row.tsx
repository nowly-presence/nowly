"use client";

import type { AdminRedeemCode } from "@/features/staff/redeem-codes/api";
import { codeStatus } from "@/features/staff/redeem-codes/code-status";
import { Badge, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@nowly/ui";
import { RiDeleteBinLine, RiFileCopyLine, RiLockUnlockLine, RiMoreLine, RiForbidLine } from "@nowly/ui/icons";
import { useFormatter, useTranslations } from "next-intl";

type Props = {
  code: AdminRedeemCode;
  busy: boolean;
  onToggle: () => void;
  onDelete: () => void;
};

export const RedeemCodeRow = ({ code, busy, onToggle, onDelete }: Props) => {
  const t = useTranslations("staff");
  const format = useFormatter();
  const status = codeStatus(code, Date.now());
  const date = (iso: string) =>
    format.dateTime(new Date(iso), {
      dateStyle: "medium",
      timeStyle: "short"
    });
  const window = [
    code.startsAt ? t("redeem-window-from", { date: date(code.startsAt) }) : null,
    code.expiresAt ? t("redeem-window-until", { date: date(code.expiresAt) }) : null
  ].filter(Boolean);

  return (
    <div className="flex items-start justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
          <Badge variant={status === "active" ? "default" : "outline"}>{t(`redeem-status-${status}`)}</Badge>
          <span className="break-words">{code.label || t("redeem-no-label")}</span>
          <span className="font-mono text-xs text-muted-foreground">{`...${code.hint}`}</span>
          {code.fingerprint ? <span className="font-mono text-xs text-muted-foreground">{code.fingerprint}</span> : null}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {[
            code.maxUses === null
              ? t("redeem-uses-unlimited", { used: code.usedCount })
              : t("redeem-uses", {
                  used: code.usedCount,
                  max: code.maxUses
                }),
            window.length > 0 ? window.join(" / ") : t("redeem-window-always"),
            t("redeem-items", { count: code.items.length })
          ].join(" / ")}
        </p>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{code.items.map((item) => item.slug).join(", ")}</p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label={t("redeem-actions")} disabled={busy} />}>
          <RiMoreLine className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          {code.fingerprint ? (
            <DropdownMenuItem onClick={() => void navigator.clipboard.writeText(code.fingerprint ?? "")}>
              <RiFileCopyLine />
              {t("redeem-copy-fingerprint")}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onClick={onToggle}>
            {code.disabledAt ? <RiLockUnlockLine /> : <RiForbidLine />}
            {code.disabledAt ? t("redeem-enable") : t("redeem-disable")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <RiDeleteBinLine />
            {t("redeem-delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};