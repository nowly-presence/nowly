"use client";

import { Frame } from "@/features/shell/components/frame";
import type { SubmissionRevisionSummary } from "@/features/account/lib/submission-api";
import { Badge } from "@nowly/ui";
import { useFormatter, useTranslations } from "next-intl";

export const SubmissionChanges = ({ revisions }: {
  revisions: SubmissionRevisionSummary[];
}) => {
  const t = useTranslations("submissionPage");
  const format = useFormatter();
  const ordered = [...revisions].reverse();
  return (
    <Frame title={t("changes-title")} description={t("changes-description")}>
      <ol className="flex min-w-0 flex-col gap-4">
        {ordered.map((revision) => (
          <li key={revision.number} className="min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className="text-sm font-medium text-foreground">{t("revision-heading", { number: revision.number })}</p>
              <span className="text-xs text-muted-foreground">
                {format.dateTime(new Date(revision.createdAt), {
                  dateStyle: "medium",
                  timeStyle: "short"
                })}
              </span>
            </div>
            {revision.changes.length === 0 ? (
              <p className="mt-1 text-xs text-muted-foreground">{t("changes-none")}</p>
            ) : (
              <ul className="mt-2 flex min-w-0 flex-col gap-1.5">
                {revision.changes.map((change, index) => (
                  <li key={`${change.field}-${change.page ?? ""}-${index}`} className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                    <Badge variant={change.kind === "removed" ? "destructive" : change.kind === "added" ? "default" : "secondary"}>
                      {t(`change-${change.kind}`)}
                    </Badge>
                    <code className="min-w-0 break-all text-foreground/80">{change.field}</code>
                    {change.page ? (
                      <span className="min-w-0 break-words text-muted-foreground [overflow-wrap:anywhere]">{t("change-page", { name: change.page })}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </Frame>
  );
};