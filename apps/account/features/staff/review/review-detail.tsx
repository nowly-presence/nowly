"use client";

import { REVIEW_MESSAGE_MAX_LENGTH } from "@nowly/presence-creator/creator-submission-policy";
import { SubmissionChanges } from "@/features/account/components/submission-changes";
import { SubmissionFiles } from "@/features/account/components/submission-files";
import { SubmissionThread } from "@/features/account/components/submission-thread";
import { downloadAnnouncementImage, publishAnnouncementNow, publishSubmission, retrySubmissionPullRequest, sendReview, verifyPublication, type PublicationCheck, type PullRequestOutcome, type FieldComment, type ReviewVerdict } from "@/features/account/lib/submission-api";
import { useSubmission } from "@/features/account/lib/use-submission";
import { Frame } from "@/features/shell/components/frame";
import { ReviewSectionCard } from "@/features/staff/review/review-section-card";
import { REVIEW_SECTIONS, SECTION_FIELD, type ReviewSection, type SectionVerdict } from "@/features/staff/review/review-sections";
import { ReviewSummary } from "@/features/staff/review/review-summary";
import { AiHistory } from "@/features/staff/review/ai-history";
import { AuthorTest } from "@/features/staff/review/author-test";
import { TestInExtension } from "@/features/staff/review/test-in-extension";
import { Link } from "@/i18n/navigation";
import { Button, RadioGroup, RadioGroupItem, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, Spinner, Textarea } from "@nowly/ui";
import { RiArrowLeftLine, RiDownload2Line } from "@nowly/ui/icons";
import { cn } from "@nowly/ui/utils";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

type DecisionVerdict = Extract<ReviewVerdict, "approve" | "request_changes" | "reject">;

const DECISIONS: readonly DecisionVerdict[] = ["approve", "request_changes", "reject"];
const MARK_OPTIONS = ["pending", "ok", "fix"] as const;

export const ReviewDetail = ({ id }: {
  id: string;
}) => {
  const t = useTranslations("staff");
  const sub = useTranslations("submissionPage");
  const format = useFormatter();
  const { load, detail, busy, error, act: runAction, reviewer, publisher, canPublish, verdicts } = useSubmission(id, t("error"));
  const [marks, setMarks] = useState<Record<ReviewSection, SectionVerdict>>({
    identity: null,
    images: null,
    texts: null,
    pages: null,
    domains: null
  });
  const [message, setMessage] = useState("");
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [verdict, setVerdict] = useState<DecisionVerdict | null>(null);
  const [checked, setChecked] = useState<PublicationCheck | null>(null);
  const [retryLog, setRetryLog] = useState<PullRequestOutcome | "running" | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const act = async (action: () => Promise<void>): Promise<void> => {
    if (!(await runAction(action))) return;

    setMessage("");
    setConfirmPublish(false);
  };

  const onDownloadImage = (): void => {
    if (!detail) return;

    setImageBusy(true);
    setImageFailed(false);
    downloadAnnouncementImage(id, `${detail.slug}-announcement.png`)
      .catch(() => setImageFailed(true))
      .finally(() => setImageBusy(false));
  };

  const decide = (value: ReviewVerdict): void => {
    if (!detail) return;

    const comments: FieldComment[] = REVIEW_SECTIONS.filter((section) => marks[section] === "fix").map((section) => ({
      field: SECTION_FIELD[section],
      message: t("fix-comment", { section: t(`sec-${section}`) })
    }));
    void act(() =>
      sendReview(id, {
        revision: detail.revision,
        verdict: value,
        message: message.trim(),
        comments
      })
    );
  };

  const done = REVIEW_SECTIONS.filter((section) => marks[section] === "ok").length;
  const flagged = REVIEW_SECTIONS.filter((section) => marks[section] === "fix").length;
  const decisions = DECISIONS.filter((value) => verdicts.includes(value));

  const choice = verdict && decisions.includes(verdict) ? verdict : (decisions[0] ?? null);
  const definition = detail?.definition ?? null;
  const hasMessage = message.trim().length > 0;
  const canSubmit = choice === "approve" ? flagged === 0 : choice === "request_changes" ? hasMessage || flagged > 0 : choice === "reject" ? hasMessage : false;
  const markLabel = (value: (typeof MARK_OPTIONS)[number]): string => t(`mark-${value}`);

  return (
    <>
      <Link href="/moderation/review" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <RiArrowLeftLine className="size-4" />
        {t("detail-back")}
      </Link>
      {load === "checking" ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
      {load === "error" ? <p className="text-sm text-destructive">{t("error")}</p> : null}
      {load === "not-found" ? <p className="text-sm text-muted-foreground">{sub("not-found")}</p> : null}
      {load === "ready" && detail ? (
        <div className="flex min-w-0 flex-col gap-5">
          <ReviewSummary detail={detail} done={done} total={REVIEW_SECTIONS.length} />

          {detail.note ? (
            <div className="min-w-0 rounded-[12px] border border-foreground/10 bg-foreground/4 px-4 py-3">
              <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground [overflow-wrap:anywhere]">{detail.note}</p>
            </div>
          ) : null}
          {detail.originalAuthor ? (
            <p role="alert" className="break-words text-sm text-destructive [overflow-wrap:anywhere]">
              {t("other-author", { name: detail.originalAuthor })}
            </p>
          ) : null}
          {detail.pullRequest.error ? (
            <p className="min-w-0 break-words text-sm text-destructive [overflow-wrap:anywhere]">
              {sub("pull-request-error")} <span className="break-all font-mono text-xs">{detail.pullRequest.error}</span>
            </p>
          ) : null}

          <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="flex min-w-0 flex-col gap-5">
              {definition
                ? REVIEW_SECTIONS.map((section) => (
                    <Frame
                      key={section}
                      title={t(`sec-${section}`)}
                      description={t(`sec-${section}-desc`)}
                      action={
                        reviewer ? (
                          <Select
                            items={MARK_OPTIONS.map((value) => ({
                              value,
                              label: markLabel(value)
                            }))}
                            value={marks[section] ?? "pending"}
                            onValueChange={(value) =>
                              value &&
                              setMarks((current) => ({
                                ...current,
                                [section]: value === "pending" ? null : (value as SectionVerdict)
                              }))
                            }
                          >
                            <SelectTrigger className="min-w-36" aria-label={t(`sec-${section}`)}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent align="end" alignItemWithTrigger={false}>
                              <SelectGroup>
                                {MARK_OPTIONS.map((value) => (
                                  <SelectItem key={value} value={value}>
                                    {markLabel(value)}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        ) : undefined
                      }
                    >
                      <div className={cn("min-w-0", marks[section] === "fix" && "rounded-[10px] ring-1 ring-destructive/40")}>
                        <ReviewSectionCard section={section} definition={definition} assets={detail.assets} />
                      </div>
                    </Frame>
                  ))
                : null}

              <SubmissionThread detail={detail} />
              <SubmissionChanges revisions={detail.revisions} />
              <AuthorTest test={detail.revisions.at(-1)?.test} />
              {reviewer ? <AiHistory id={id} /> : null}
              <SubmissionFiles files={detail.files} />
            </div>

            <aside className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-6 xl:self-start">
              {reviewer && choice ? (
                <Frame
                  title={t("detail-decision")}
                  description={t("detail-decision-description")}
                  footer={
                    <>
                      <span className="min-w-0 break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
                        {flagged > 0 ? t("detail-flagged", { count: flagged }) : (error ?? "")}
                      </span>
                      <Button variant={choice === "reject" ? "destructive" : "default"} disabled={busy || !canSubmit} onClick={() => decide(choice)}>
                        {t("detail-submit")}
                      </Button>
                    </>
                  }
                >
                  <RadioGroup value={choice} onValueChange={(value) => setVerdict(value as DecisionVerdict)} aria-label={t("detail-decision")}>
                    {decisions.map((value) => (
                      <label key={value} className="flex cursor-pointer items-start gap-3 text-sm">
                        <RadioGroupItem value={value} className="mt-0.5" />
                        <span className="flex min-w-0 flex-col">
                          <span className="font-medium text-foreground">{t(`decision-${value}`)}</span>
                          <span className="text-xs text-muted-foreground">{t(`decision-${value}-hint`)}</span>
                        </span>
                      </label>
                    ))}
                  </RadioGroup>
                  <Textarea
                    value={message}
                    disabled={busy}
                    maxLength={REVIEW_MESSAGE_MAX_LENGTH}
                    placeholder={t("peek-message-placeholder")}
                    aria-label={t("peek-message-placeholder")}
                    onChange={(event) => setMessage(event.target.value)}
                  />
                </Frame>
              ) : null}
              {detail.announcement ? (
                <Frame
                  title={t("announcement-title")}
                  description={t("announcement-description")}
                  action={
                    publisher && detail.announcement.status === "scheduled" ? (
                      <Button variant="secondary" disabled={busy} onClick={() => void act(() => publishAnnouncementNow(id))}>
                        {t("announcement-publish-now")}
                      </Button>
                    ) : undefined
                  }
                >
                  <p className="text-sm text-muted-foreground">
                    {detail.announcement.status === "sent"
                      ? t("announcement-sent", {
                          date: format.dateTime(new Date(detail.announcement.sentAt ?? detail.announcement.scheduledFor), {
                            dateStyle: "medium",
                            timeStyle: "short"
                          })
                        })
                      : t("announcement-scheduled", {
                          date: format.dateTime(new Date(detail.announcement.scheduledFor), {
                            dateStyle: "medium",
                            timeStyle: "short"
                          })
                        })}
                  </p>
                  {publisher ? (
                    <Button variant="outline" className="w-full" disabled={busy || imageBusy} onClick={onDownloadImage}>
                      {imageBusy ? <Spinner data-icon="inline-start" /> : <RiDownload2Line data-icon="inline-start" />}
                      {t("announcement-download-image")}
                    </Button>
                  ) : null}
                  {imageFailed ? <p className="text-sm text-destructive">{t("error")}</p> : null}
                  {error ? <p className="break-words text-sm text-destructive [overflow-wrap:anywhere]">{error}</p> : null}
                </Frame>
              ) : null}
              {canPublish ? (
                <Frame
                  title={t("publish-title")}
                  description={t("publish-description")}
                  action={
                    confirmPublish ? undefined : (
                      <Button variant="secondary" disabled={busy} onClick={() => setConfirmPublish(true)}>
                        {sub("publish")}
                      </Button>
                    )
                  }
                >
                  {confirmPublish ? (
                    <>
                      <p className="text-sm text-muted-foreground">{sub("publish-confirm")}</p>
                      <div className="flex gap-2">
                        <Button disabled={busy} onClick={() => void act(() => publishSubmission(id, detail.revision))}>
                          {t("detail-publish-confirm")}
                        </Button>
                        <Button variant="ghost" disabled={busy} onClick={() => setConfirmPublish(false)}>
                          {t("peek-cancel")}
                        </Button>
                      </div>
                    </>
                  ) : null}
                </Frame>
              ) : null}
              {publisher && detail.status === "in_progress" ? (
                <>
                  <Frame
                    title={t("verify-title")}
                    description={t("verify-description")}
                    action={
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() => {
                          setChecked(null);
                          void act(async () => setChecked(await verifyPublication(id)));
                        }}
                      >
                        {t("verify-action")}
                      </Button>
                    }
                  >
                    {checked ? <p className="break-words text-sm text-muted-foreground [overflow-wrap:anywhere]">{t(`verify-${checked}`)}</p> : null}
                  </Frame>
                  <Frame
                    title={t("retry-pr-title")}
                    description={t("retry-pr-description")}
                    action={
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() => {
                          setRetryLog("running");
                          void act(async () => {
                            try {
                              setRetryLog(await retrySubmissionPullRequest(id));
                            } catch (failure) {
                              setRetryLog("failed");
                              throw failure;
                            }
                          });
                        }}
                      >
                        {t("retry-pr-action")}
                      </Button>
                    }
                  >
                    <div
                      className="max-h-40 max-w-full min-w-0 overflow-auto rounded-md border bg-muted/30 p-3 font-mono text-xs"
                      role="log"
                      aria-live="polite"
                    >
                      <p className="break-words [overflow-wrap:anywhere]">
                        {t("retry-pr-last-error")} {detail.pullRequest.error ?? t("retry-pr-no-error")}
                      </p>
                      {retryLog ? (
                        <p className="mt-1 break-words [overflow-wrap:anywhere]">
                          {t("retry-pr-result")} {t(`retry-pr-${retryLog}`)}
                        </p>
                      ) : null}
                      {detail.history
                        .slice(-5)
                        .reverse()
                        .map((entry, index) => (
                          <p key={`${entry.createdAt}-${index}`} className="mt-1 break-words [overflow-wrap:anywhere]">
                            {new Date(entry.createdAt).toLocaleString()} · {entry.type}
                            {entry.note ? ` · ${entry.note}` : ""}
                          </p>
                        ))}
                    </div>
                  </Frame>
                </>
              ) : null}
              {reviewer && definition ? <TestInExtension id={id} /> : null}
              {reviewer && definition && verdicts.includes("request_changes") ? <TestInExtension id={id} kind="edit" /> : null}
            </aside>
          </div>
        </div>
      ) : null}
    </>
  );
};