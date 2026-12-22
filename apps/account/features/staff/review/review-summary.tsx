"use client";

import { SubmissionStatusBadge } from "@/features/account/components/submission-status-badge";
import type { SubmissionDetail } from "@/features/account/lib/submission-api";
import { submissionSubtitle } from "@/features/account/lib/submission-text";
import { Progress } from "@nowly/ui";
import { RiExternalLinkLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";

const PERCENT = 100;

export const ReviewSummary = ({ detail, done, total }: {
  detail: SubmissionDetail;
  done: number;
  total: number;
}) => {
  const t = useTranslations("staff");
  const sub = useTranslations("submissionPage");

  return (
    <section className="flex min-w-0 flex-col gap-1 rounded-[16px] bg-foreground/4 p-1 ring-1 ring-foreground/10">
      <div className="flex min-w-0 flex-col gap-4 rounded-[12px] bg-background p-4 ring-1 ring-foreground/10 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 break-words text-xl font-semibold tracking-tight text-foreground [overflow-wrap:anywhere]">{detail.name}</h1>
            <SubmissionStatusBadge status={detail.status} />
          </div>
          <p className="break-words text-sm text-muted-foreground [overflow-wrap:anywhere]">{submissionSubtitle(detail, sub)}</p>
          {detail.pullRequest.url ? (
            <a
              href={detail.pullRequest.url}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex w-fit max-w-full items-center gap-1 text-sm text-foreground underline underline-offset-4"
            >
              <span className="truncate">{sub("pull-request")}</span>
              <RiExternalLinkLine className="size-3.5 shrink-0" />
            </a>
          ) : null}
        </div>
        <div className="flex w-full shrink-0 flex-col gap-2 lg:w-64">
          <span className="text-xs text-muted-foreground">{t("detail-progress", { done, total })}</span>
          <Progress value={(done / total) * PERCENT} className="w-full" />
        </div>
      </div>
    </section>
  );
};