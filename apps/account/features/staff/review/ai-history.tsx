"use client";

import { fetchAiHistory, type AiHistoryBlock } from "@/features/account/lib/submission-api";
import { Frame } from "@/features/shell/components/frame";
import { Badge } from "@nowly/ui";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

type Load = "loading" | "ready" | "error";

export const AiHistory = ({ id }: {
  id: string;
}) => {
  const t = useTranslations("staff");
  const locale = useLocale();
  const [load, setLoad] = useState<Load>("loading");
  const [blocks, setBlocks] = useState<AiHistoryBlock[]>([]);

  useEffect(() => {
    void fetchAiHistory(id)
      .then((result) => {
        setBlocks(result);
        setLoad("ready");
      })
      .catch(() => setLoad("error"));
  }, [id]);

  const day = (value: string): string => new Date(value).toLocaleDateString(locale);

  if (load === "loading") return null;

  if (load === "error") return (
    <Frame title={t("ai-history-title")} description={t("ai-history-error")}>
      {null}
    </Frame>
  );

  if (blocks.length === 0) return (
    <Frame title={t("ai-history-title")} description={t("ai-history-none")}>
      {null}
    </Frame>
  );

  return (
    <Frame title={t("ai-history-title")} description={t("ai-history-description")} padded={false}>
      {blocks.map((block) => (
        <div key={`${block.submissionId}-${block.revision}`} className="flex flex-col">
          <div className="flex min-w-0 flex-col gap-0.5 bg-foreground/4 px-4 py-2">
            <span className="break-words text-sm font-medium text-foreground [overflow-wrap:anywhere]">
              {t("ai-history-block", {
                revision: block.revision,
                author: block.author?.name ?? "?"
              })}
            </span>
            <span className="text-xs text-muted-foreground">
              {t("ai-history-range", {
                count: block.calls.length,
                from: day(block.from),
                to: day(block.to)
              })}
            </span>
          </div>
          <ul className="max-h-80 max-w-full divide-y divide-border overflow-auto">
            {block.calls.map((call, index) => (
              <li key={`${call.at}-${index}`} className="flex min-w-0 items-center gap-3 px-4 py-1.5 font-mono text-xs">
                <span className="shrink-0 text-muted-foreground tabular-nums">{new Date(call.at).toLocaleString(locale)}</span>
                <span className="shrink-0 text-foreground">{call.tool}</span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground" title={call.summary}>
                  {call.summary}
                </span>
                <Badge variant={call.status === "ok" ? "secondary" : "destructive"}>{call.status}</Badge>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Frame>
  );
};