"use client";

import type { FeatureFlag } from "@nowly/shared/feature-flags";
import { Badge, Button, Input } from "@nowly/ui";
import { RiCheckLine, RiDeleteBinLine, RiFileCopyLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useState } from "react";

export const FlagRow = ({ flag, busy, onSave, onPublish, onDelete }: {
  flag: FeatureFlag;
  busy: boolean;
  onSave: (percent: number) => void;
  onPublish: () => void;
  onDelete: () => void;
}) => {
  const t = useTranslations("staff");
  const [percent, setPercent] = useState(String(flag.percent));
  const [copied, setCopied] = useState(false);
  const value = Math.min(100, Math.max(0, Math.round(Number(percent) || 0)));
  const published = flag.publishedAt !== null;
  const state = published ? "published" : flag.percent === 0 ? "off" : flag.percent === 100 ? "on" : "partial";

  return (
    <div className="flex flex-col gap-3 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-medium text-foreground">{flag.label}</p>
        <Badge variant={state === "off" ? "outline" : "default"}>{t(`flags-state-${state}`, { percent: flag.percent })}</Badge>
        <Button variant="outline" size="sm" onClick={() => void navigator.clipboard.writeText(flag.id).then(() => setCopied(true))}>
          {copied ? <RiCheckLine /> : <RiFileCopyLine />}
          <code className="font-mono">{flag.id}</code>
        </Button>
      </div>
      {flag.note ? <p className="text-xs text-muted-foreground">{flag.note}</p> : null}
      <div className="flex flex-wrap items-center gap-2">
        {published ? null : (
          <>
            <Input className="w-20" type="number" min={0} max={100} value={percent} onChange={(event) => setPercent(event.target.value)} />
            <span className="text-sm text-muted-foreground">%</span>
            <Button size="sm" disabled={busy || value === flag.percent} onClick={() => onSave(value)}>
              {t("flags-save")}
            </Button>
            <Button size="sm" variant="outline" disabled={busy || flag.percent === 0} onClick={() => onSave(0)}>
              {t("flags-block")}
            </Button>
            <Button size="sm" variant="outline" disabled={busy || flag.percent === 100} onClick={() => onSave(100)}>
              {t("flags-everyone")}
            </Button>
            <Button size="sm" variant="outline" disabled={busy || flag.percent === 0} onClick={() => window.confirm(t("flags-publish-confirm")) && onPublish()}>
              {t("flags-publish")}
            </Button>
          </>
        )}
        <Button size="sm" variant="ghost" disabled={busy} onClick={onDelete} aria-label={t("flags-delete")}>
          <RiDeleteBinLine />
        </Button>
      </div>
    </div>
  );
};