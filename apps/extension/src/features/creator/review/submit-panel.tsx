import { useEffect, useMemo, useState } from "react";
import { RiExternalLinkLine, RiRefreshLine, RiSendPlaneLine } from "@remixicon/react";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { openUrl } from "@/shared/browser-links";
import { buildTextFiles, creatorDefinition } from "@nowly/presence-creator/creator-export";
import { removeUnusedVariables, unusedVariables } from "@nowly/presence-creator/creator-draft";
import { authorFromAccount, canEditSubmission, sameAuthor, type CreatorSubmitError } from "@nowly/presence-creator/creator-submission";
import type { CreatorDraft, SubmissionStatus } from "@nowly/presence-creator/creator-types";
import { useSubmissionDetail } from "@/hooks/use-submission-detail";
import { Button } from "@/ui/button";
import { Card } from "@/ui/card";
import { creatorSignature } from "@/shared/creator/creator-signature";
import { SubmissionFeedback } from "@/features/creator/review/submission-feedback";
import { ReceivedProposal } from "@/features/creator/review/received-proposal";
import { testReport } from "@/features/creator/review/page-test";
import { UnusedElementsSheet } from "@/features/creator/review/unused-elements-sheet";
import { AccountConnectButton } from "@/components/shared/account-connect-button";
import { useCreatorAccount } from "@/hooks/use-creator-account";
import type { DraftUpdate } from "@/features/creator/use-draft-editor";

const PENDING_STATUSES: readonly SubmissionStatus[] = ["submitted", "approved", "in_progress"];

const SUBMIT_ERROR_KEYS: Record<CreatorSubmitError, MessageKey> = {
  UNAUTHORIZED: "creator.submit.errorUnauthorized",
  CREATOR_REQUIRED: "creator.submit.errorUnauthorized",
  UNAVAILABLE: "creator.submit.errorUnavailable",
  INVALID: "creator.submit.errorInvalid",
  NETWORK: "creator.submit.errorNetwork",
  NAME_TAKEN: "creator.issue.nameTaken",
  STALE_REVISION: "creator.submit.errorOutdated",
  CODE_CHANGED: "creator.submit.errorCodeChanged",
  SUBMISSION_PENDING: "creator.submit.errorPending",
  ADULT_SITE: "content.submitAdult",
  MALICIOUS_SITE: "content.refusedMalicious",
  DISCORD_APP_RESERVED: "content.refusedDiscordApp"
};

export const SubmitPanel = ({ draft, update, blocked }: {
  draft: CreatorDraft;
  update: DraftUpdate;
  blocked: boolean;
}) => {
  const { t } = useI18n();
  const { account, refresh } = useCreatorAccount();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submission = draft.submission;
  const isUpdate = draft.baseRevision !== undefined;
  const thread = useSubmissionDetail(submission?.id ?? null);
  const [confirming, setConfirming] = useState(false);
  const unused = useMemo(() =>
    draft.pages.flatMap((page) => {
      const variables = unusedVariables(page);
      return variables.length > 0 ? [{ page, variables }] : [];
    }), [draft.pages]);

  const ready = Boolean(account?.creator);
  const pending = submission ? PENDING_STATUSES.includes(submission.status) : false;
  const signature = useMemo(() => (submission ? creatorSignature(draft) : ""), [draft, submission]);
  const unchanged = Boolean(submission) && draft.sentSignature === signature;
  const untested = !draft.test?.runs;

  useEffect(() => {
    if (!account?.creator || isUpdate) return;

    const author = authorFromAccount(account);
    update((current) => (sameAuthor(current.author, author) ? current : { ...current, author }));
  }, [account, isUpdate, update]);

  const latestDetail = thread.detail;
  const reloadThread = thread.reload;

  useEffect(() => {
    if (!latestDetail || !submission || latestDetail.id !== submission.id) return;
    if (latestDetail.status === submission.status && latestDetail.revision === submission.revision && latestDetail.prUrl === submission.prUrl) return;

    update({
      submission: {
        ...submission,
        status: latestDetail.status,
        revision: latestDetail.revision,
        prUrl: latestDetail.prUrl,
        note: latestDetail.note
      }
    });
  }, [latestDetail, submission, update]);

  useEffect(() => {
    if (!submission) return;

    const onFocus = () => void reloadThread();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [submission, reloadThread]);

  const refreshStatus = async () => {
    if (!submission) return;

    const [latest] = await sendMessage("CREATOR_FETCH_SUBMISSIONS", {
      ids: [submission.id]
    });
    if (latest) update({ submission: latest });
    await thread.reload();
  };

  const submit = async (sent: CreatorDraft) => {
    const { logo, icon, thumbnail } = sent.assets;

    if (!logo || !icon || !thumbnail) return;

    setSending(true);
    setError(null);
    const result = await sendMessage("CREATOR_SUBMIT", {
      definition: creatorDefinition(sent),
      translate: sent.translationMode === "auto",
      baseRevision: sent.baseRevision,
      test: testReport(sent),
      files: buildTextFiles(sent),
      assets: {
        logo,
        icon,
        thumbnail,
        thumbnailRightsConfirmed: sent.assets.thumbnailRightsConfirmed
      }
    });
    setSending(false);

    if (result.ok) {
      update({
        submission: result.submission,
        sentSignature: creatorSignature(sent)
      });
      await thread.reload();
    } else {
      if (result.error === "CREATOR_REQUIRED" || result.error === "UNAUTHORIZED") void refresh();
      if (result.error !== "UNAUTHORIZED") setError(result.error === "INVALID" && result.message ? result.message : t(SUBMIT_ERROR_KEYS[result.error]));
    }
  };

  const removeAndSubmit = () => {
    const pages = removeUnusedVariables(draft.pages);
    setConfirming(false);
    update({ pages });
    void submit({ ...draft, pages });
  };

  if (!ready && canEditSubmission(submission)) {
    return (
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-label-lg font-medium">{t(account ? "creator.submit.permissionTitle" : "creator.submit.signInTitle")}</span>
          <span className="text-label-md text-muted">{t(account ? "creator.submit.permissionHint" : "creator.submit.signInHint")}</span>
        </div>
        <AccountConnectButton variant="solid" permission="creator" />
      </Card>
    );
  }

  const proposed = thread.detail?.reviews.filter((review) => review.revision === thread.detail?.revision && review.definition).at(-1)?.definition;

  const sendLabel: MessageKey = isUpdate ? "creator.submit.propose" : submission ? "creator.submit.resend" : "creator.submit.send";

  return (
    <Card className="flex flex-col gap-4 p-4">
      {account && (
        <div className="flex items-center gap-3">
          {account.user.image ? (
            <img src={account.user.image} alt="" className="size-9 rounded-full" />
          ) : (
            <span className="flex size-9 items-center justify-center rounded-full bg-hover text-label-lg">{account.user.name.charAt(0)}</span>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-label-lg font-medium">{account.user.name}</span>
            <span className="text-label-md text-muted">{t("creator.submit.viaDiscord")}</span>
          </div>
        </div>
      )}

      {submission && (
        <div className="flex flex-col gap-3 border-t border-line pt-3">
          <SubmissionFeedback submission={submission} reviews={thread.detail?.reviews ?? []} actionable={canEditSubmission(submission)} />
          {proposed && canEditSubmission(submission) && <ReceivedProposal definition={proposed} update={update} />}
          {(pending || submission.prUrl) && (
            <div className="flex flex-wrap gap-2">
              {pending && (
                <Button size="sm" variant="secondary" icon={<RiRefreshLine className="size-4" />} onClick={() => void refreshStatus()}>
                  {t("creator.submit.refresh")}
                </Button>
              )}
              {submission.prUrl && (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<RiExternalLinkLine className="size-4" />}
                  onClick={() => submission.prUrl && openUrl(submission.prUrl)}
                >
                  {t("creator.submit.pullRequest")}
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {canEditSubmission(submission) && (
        <>
          {blocked && <p className="text-label-md text-muted">{t("creator.submit.blocked")}</p>}
          <p className="text-label-sm text-muted">
            {draft.translationMode === "auto"
              ? t("creator.submit.autoTranslate")
              : t("creator.submit.manualTranslate")}
          </p>
          {isUpdate && <p className="text-label-sm text-muted">{t("creator.submit.keepsAuthor", { name: draft.author.name })}</p>}
          {untested && !blocked && !unchanged && <p className="text-label-md text-muted">{t("creator.test.required")}</p>}
          {error && <p className="text-label-md text-danger">{error}</p>}
          {unchanged && !blocked && <p className="text-label-md text-muted">{t("creator.submit.unchanged")}</p>}
          <Button
            icon={<RiSendPlaneLine className="size-4" />}
            loading={sending}
            disabled={blocked || unchanged || untested}
            onClick={() => (unused.length > 0 ? setConfirming(true) : void submit(draft))}
          >
            {t(sendLabel)}
          </Button>
          <UnusedElementsSheet open={confirming} unused={unused} onClose={() => setConfirming(false)} onConfirm={removeAndSubmit} />
        </>
      )}
    </Card>
  );
};