"use client";

import { Frame } from "@/features/shell/components/frame";
import type { SubmissionDetail } from "@/features/account/lib/submission-api";
import { Badge } from "@nowly/ui";
import { useFormatter, useTranslations } from "next-intl";

type ThreadTone = "default" | "secondary" | "destructive" | "outline";

type Entry = {
  key: string;
  at: string;
  who: string | null;
  label: string;
  tone: ThreadTone;
  revision: number | null;
  body: string | null;
  comments: Array<{
    field: string;
    page?: string;
    message: string;
  }>;
};

const reviewTone = (verdict: string): ThreadTone => {
  if (verdict === "approve") return "default";
  if (verdict === "reject") return "destructive";
  if (verdict === "request_changes") return "outline";

  return "secondary";
};

const eventTone = (type: string): ThreadTone => {
  if (type === "review.reject" || type === "pr.collision" || type === "pr.code_changed") return "destructive";
  if (type === "resubmitted" || type === "submitted") return "secondary";
  if (type === "published" || type === "publish") return "default";

  return "outline";
};

const buildEntries = (detail: SubmissionDetail, labelOf: (type: string) => string): Entry[] => {
  const reviews: Entry[] = detail.reviews.map((review) => ({
    key: `review-${review.id}`,
    at: review.createdAt,
    who: review.reviewer?.name ?? null,
    label: labelOf(`review.${review.verdict}`),
    tone: reviewTone(review.verdict),
    revision: review.revision,
    body: review.message || null,
    comments: review.comments
  }));
  const events: Entry[] = detail.history
    .filter((event) => !event.type.startsWith("review."))
    .map((event, index) => ({
      key: `event-${index}`,
      at: event.createdAt,
      who: event.actor?.name ?? null,
      label: labelOf(event.type),
      tone: eventTone(event.type),
      revision: event.revision,
      body: event.note,
      comments: []
    }));
  return [...reviews, ...events].sort((a, b) => b.at.localeCompare(a.at));
};

export const SubmissionThread = ({ detail }: {
  detail: SubmissionDetail;
}) => {
  const t = useTranslations("submissionPage");
  const format = useFormatter();
  const labelOf = (type: string): string => {
    const key = `event-${type.replace(".", "-")}`;
    return t.has(key) ? t(key) : type;
  };
  const entries = buildEntries(detail, labelOf);
  return (
    <Frame title={t("thread-title")} description={t("thread-description")}>
      {entries.length === 0 ? <p className="text-sm text-muted-foreground">{t("thread-empty")}</p> : null}
      <ol className="flex flex-col gap-3">
        {entries.map((entry) => (
          <li key={entry.key} className="min-w-0 rounded-[12px] bg-foreground/3 p-3 ring-1 ring-foreground/10">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Badge variant={entry.tone}>{entry.label}</Badge>
                {entry.revision ? <span className="text-xs text-muted-foreground">{t("revision-heading", { number: entry.revision })}</span> : null}
              </div>
              <time dateTime={entry.at} className="shrink-0 text-xs text-muted-foreground">
                {format.dateTime(new Date(entry.at), {
                  dateStyle: "medium",
                  timeStyle: "short"
                })}
              </time>
            </div>
            {entry.who ? <p className="mt-1 break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">{entry.who}</p> : null}
            {entry.body ? (
              <p className="mt-2 min-w-0 whitespace-pre-wrap break-words text-sm text-foreground/85 [overflow-wrap:anywhere]">{entry.body}</p>
            ) : null}
            {entry.comments.length ? (
              <ul className="mt-3 flex flex-col gap-2">
                {entry.comments.map((comment, index) => (
                  <li key={index} className="min-w-0 rounded-lg bg-background px-3 py-2 text-sm ring-1 ring-foreground/10">
                    <code className="break-all text-xs text-muted-foreground">{comment.page ? `${comment.field} (${comment.page})` : comment.field}</code>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-foreground/85 [overflow-wrap:anywhere]">{comment.message}</p>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>
    </Frame>
  );
};