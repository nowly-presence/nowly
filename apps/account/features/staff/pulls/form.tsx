"use client";

import { previewPullReview, PullApiError, sendPullReview, type PullDetail, type PullVerdict } from "@/features/staff/pulls/api";
import { Frame } from "@/features/shell/components/frame";
import { REVIEW_MESSAGE_MAX_LENGTH } from "@nowly/presence-creator/creator-submission-policy";
import { Button, RadioGroup, RadioGroupItem, Textarea } from "@nowly/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const VERDICTS: readonly PullVerdict[] = ["comment", "request_changes", "approve", "reject"];

export const PullReviewForm = ({ pull, onChanged }: {
  pull: PullDetail;
  onChanged: () => void;
}) => {
  const t = useTranslations("staff");
  const [verdict, setVerdict] = useState<PullVerdict>("comment");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<{
    comment: string;
    rewritten: boolean;
  } | null>(null);
  const [finalComment, setFinalComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setPreview(null);
    setSent(false);
    setError(null);
  }, [pull.headSha]);

  const trimmed = message.trim();
  const canPreview = verdict === "approve" || trimmed.length > 0;

  const failure = (caught: unknown): string => {
    if (caught instanceof PullApiError && caught.code === "STALE_PULL") return t("pull-stale");
    if (caught instanceof PullApiError && caught.code === "PULL_NOT_OPEN") return t("pull-not-open");
    if (caught instanceof PullApiError && caught.code === "PULL_NOT_FOUND") return t("pull-not-found");
    if (caught instanceof PullApiError && caught.code === "REPOSITORY_UNAVAILABLE") return t("pull-unavailable");
    if (caught instanceof PullApiError && caught.code === "INVALID_REVIEW") return t("pull-message-required");

    return t("pull-review-error");
  };

  const runPreview = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    setSent(false);

    try {
      const result = await previewPullReview(pull.number, {
        verdict,
        message: trimmed
      });
      setPreview(result);
      setFinalComment(result.comment);
    } catch (caught) {
      setError(failure(caught));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (comment: string): Promise<void> => {
    if (verdict === "reject" && !window.confirm(t("pull-reject-confirm"))) return;

    setBusy(true);
    setError(null);

    try {
      await sendPullReview(pull.number, {
        verdict,
        comment,
        headSha: pull.headSha
      });
      setSent(true);
      setPreview(null);
      setMessage("");
      setFinalComment("");
      onChanged();
    } catch (caught) {
      setError(failure(caught));
    } finally {
      setBusy(false);
    }
  };

  const pick = (value: PullVerdict): void => {
    setVerdict(value);
    setPreview(null);
    setError(null);
  };

  return (
    <Frame title={t("pull-review-title")} description={t("pull-review-description")}>
      <RadioGroup value={verdict} onValueChange={(value) => pick(value as PullVerdict)} aria-label={t("pull-review-title")} disabled={busy}>
        {VERDICTS.map((value) => (
          <label key={value} className="flex cursor-pointer items-center gap-2 text-sm">
            <RadioGroupItem value={value} />
            <span className={value === "reject" ? "text-destructive" : "text-foreground"}>{t(`pull-verdict-${value}`)}</span>
          </label>
        ))}
      </RadioGroup>

      {preview ? (
        <>
          <p className="text-xs text-muted-foreground">{t("pull-preview-title")}</p>
          <Textarea
            value={finalComment}
            maxLength={REVIEW_MESSAGE_MAX_LENGTH}
            disabled={busy}
            aria-label={t("pull-preview-title")}
            onChange={(event) => setFinalComment(event.target.value)}
          />
          {!preview.rewritten && trimmed.length > 0 ? <p className="text-xs text-muted-foreground">{t("pull-preview-fallback")}</p> : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button
              variant={verdict === "reject" ? "destructive" : "default"}
              disabled={busy || ((verdict === "comment" || verdict === "request_changes") && finalComment.trim().length === 0)}
              onClick={() => void submit(finalComment.trim())}
            >
              {t("pull-send")}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => setPreview(null)}>
              {t("peek-cancel")}
            </Button>
          </div>
        </>
      ) : (
        <>
          <Textarea
            value={message}
            maxLength={REVIEW_MESSAGE_MAX_LENGTH}
            disabled={busy}
            placeholder={t("pull-message-placeholder")}
            aria-label={t("pull-message-placeholder")}
            onChange={(event) => setMessage(event.target.value)}
          />
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {verdict === "reject" && trimmed.length === 0 ? (
            <Button variant="destructive" disabled={busy} onClick={() => void submit("")}>
              {t("pull-send")}
            </Button>
          ) : (
            <Button disabled={busy || !canPreview} onClick={() => void runPreview()}>
              {t("pull-preview")}
            </Button>
          )}
        </>
      )}

      {sent ? <p className="text-sm text-muted-foreground">{t("pull-sent")}</p> : null}
    </Frame>
  );
};