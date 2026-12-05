"use client";

import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@nowly/ui";
import { RiCheckLine, RiFileCopyLine } from "@nowly/ui/icons";
import { formatRedeemCode, redeemFingerprint } from "@nowly/shared/redeem-codes";
import { useTranslations } from "next-intl";
import { useState } from "react";

export const CodeRevealDialog = ({ code, onClose }: {
  code: string;
  onClose: () => void;
}) => {
  const t = useTranslations("staff");
  const [copied, setCopied] = useState(false);
  const shown = formatRedeemCode(code);

  const copyFingerprint = (): void => {
    void redeemFingerprint(code).then((print) => navigator.clipboard.writeText(print));
  };

  const copy = (): void => {
    void navigator.clipboard.writeText(shown).then(() => setCopied(true));
  };

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="gap-4 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("redeem-created-title")}</DialogTitle>
          <DialogDescription>{t("redeem-created-description")}</DialogDescription>
        </DialogHeader>
        <p className="rounded-md bg-muted px-3 py-4 text-center font-mono text-lg tracking-wider break-all select-all">{shown}</p>
        <DialogFooter>
          <Button variant="outline" onClick={copy}>
            {copied ? <RiCheckLine /> : <RiFileCopyLine />}
            {copied ? t("redeem-copied") : t("redeem-copy")}
          </Button>
          <Button variant="outline" onClick={copyFingerprint}>
            <RiFileCopyLine />
            {t("redeem-copy-fingerprint")}
          </Button>
          <Button onClick={onClose}>{t("redeem-close")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};