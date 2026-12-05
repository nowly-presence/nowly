"use client";

import { Frame } from "@/features/shell/components/frame";
import { redeemFingerprint } from "@nowly/shared/redeem-codes";
import { Button, Field, FieldLabel, Input } from "@nowly/ui";
import { RiCheckLine, RiFileCopyLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

export const FingerprintCard = () => {
  const t = useTranslations("staff");
  const [code, setCode] = useState("");
  const [print, setPrint] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);

    if (code.trim().length < 4) {
      setPrint("");
      return;
    }

    let live = true;
    void redeemFingerprint(code).then((value) => live && setPrint(value));
    return () => {
      live = false;
    };
  }, [code]);

  const copy = (): void => {
    void navigator.clipboard.writeText(print).then(() => setCopied(true));
  };

  return (
    <Frame title={t("redeem-print-title")} description={t("redeem-print-description")}>
      <div className="flex flex-col gap-3">
        <Input
          value={code}
          maxLength={80}
          spellCheck={false}
          autoComplete="off"
          placeholder="XXXX-XXXX-XXXX-XXXX"
          onChange={(event) => setCode(event.target.value)}
        />
        {print ? (
          <Field>
            <FieldLabel>{t("redeem-print-label")}</FieldLabel>
            <div className="flex items-center gap-2">
              <code className="rounded bg-muted px-2 py-1 font-mono text-sm">{print}</code>
              <Button variant="outline" size="sm" onClick={copy}>
                {copied ? <RiCheckLine /> : <RiFileCopyLine />}
                {t("redeem-print-copy")}
              </Button>
            </div>
          </Field>
        ) : null}
      </div>
    </Frame>
  );
};