import { useEffect, useMemo, useState } from "react";
import { RiApps2Line, RiRefreshLine, RiSendPlaneLine } from "@remixicon/react";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { useNav } from "@/hooks/navigation-provider";
import { presenceSlug } from "@nowly/presence-creator/creator-draft";
import { buildTextFiles, creatorDefinition } from "@nowly/presence-creator/creator-export";
import { removeUnusedVariables, unusedVariables } from "@nowly/presence-creator/creator-draft";
import { authorFromAccount, canEditSubmission, sameAuthor, type CreatorSubmitError } from "@nowly/presence-creator/creator-submission";
import type { CreatorDraft, SubmissionStatus } from "@nowly/presence-creator/creator-types";
import { useSubmissionDetail } from "@/hooks/use-submission-detail";
import { Button } from "@/ui/button";
import { Row, SwitchRow } from "@/ui/row";
import { useAiHistory } from "@/hooks/use-ai-history";
import { unsentCalls } from "@/shared/builder/history";
import { creatorSignature } from "@/shared/creator/creator-signature";
import { SubmissionFeedback } from "@/features/creator/review/submission-feedback";
import { NotifyRow } from "@/features/creator/review/notify-row";
import { ReceivedProposal } from "@/features/creator/review/received-proposal";
import { testReport } from "@/shared/creator/page-test";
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
  const { push } = useNav();
  const { account, refresh } = useCreatorAccount();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submission = draft.submission;
  const isUpdate = draft.baseRevision !== undefined;
  const thread = useSubmissionDetail(submission?.id ?? null);
  const [confirming, setConfirming] = useState(false);
  const [shareAi, setShareAi] = useState(true);
  const aiCalls = unsentCalls(useAiHistory()[draft.id]).length;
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
      shareAiHistory: shareAi,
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

  const leading = (
    <span className="flex size-8 items-center justify-center rounded-md bg-hover text-muted [&>svg]:size-4">
      <RiSendPlaneLine />
    </span>
  );

  if (!ready && canEditSubmission(submission)) {
    return (
      <div>
        <Row
          leading={leading}
          title={t("creator.submit.title")}
          description={
            untested
              ? t("creator.test.required")
              : t(account ? "creator.submit.permissionTitle" : "creator.submit.signInTitle")
          }
          trailing={<AccountConnectButton size="sm" variant="solid" permission="creator" disabled={untested} />}
        />
      </div>
    );
  }

  const proposed = thread.detail?.reviews.filter((review) => review.revision === thread.detail?.revision && review.definition).at(-1)?.definition;

  const sendLabel: MessageKey = isUpdate ? "creator.submit.propose" : submission ? "creator.submit.resend" : "creator.submit.send";
  const editable = canEditSubmission(submission);
  const hint = blocked
    ? t("creator.submit.blocked")
    : unchanged
      ? t("creator.submit.unchanged")
      : untested
        ? t("creator.test.required")
        : isUpdate
          ? t("creator.submit.keepsAuthor", { name: draft.author.name })
          : t(draft.translationMode === "auto" ? "creator.submit.autoTranslate" : "creator.submit.manualTranslate");

  return (
    <div>
      <Row
        leading={leading}
        title={t("creator.submit.title")}
        description={error ? <span className="text-danger">{error}</span> : editable ? hint : undefined}
        trailing={
          editable ? (
            <Button
              size="sm"
              loading={sending}
              disabled={blocked || unchanged || untested}
              onClick={() => (unused.length > 0 ? setConfirming(true) : void submit(draft))}
            >
              {t(sendLabel)}
            </Button>
          ) : undefined
        }
      />
      {editable && aiCalls > 0 && (
        <SwitchRow
          title={t("creator.submit.aiTitle")}
          description={t("creator.submit.aiText")}
          checked={shareAi}
          onChange={setShareAi}
          label={t("creator.submit.aiTitle")}
        />
      )}
      {submission && (
        <div className="flex flex-col gap-3 px-4 pb-4">
          <SubmissionFeedback submission={submission} reviews={thread.detail?.reviews ?? []} actionable={editable} />
          {proposed && editable && <ReceivedProposal definition={proposed} update={update} />}
          {submission.status !== "published" && <NotifyRow />}
          {(pending || submission.status === "published") && (
            <div className="flex flex-wrap gap-2">
              {pending && (
                <Button size="sm" variant="secondary" icon={<RiRefreshLine className="size-4" />} onClick={() => void refreshStatus()}>
                  {t("creator.submit.refresh")}
                </Button>
              )}
              {submission.status === "published" && (
                <Button
                  size="sm"
                  icon={<RiApps2Line className="size-4" />}
                  onClick={() =>
                    push({
                      name: "presence",
                      slug: presenceSlug(draft.name)
                    })
                  }
                >
                  {t("creator.submit.viewInLibrary")}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
      <UnusedElementsSheet open={confirming} unused={unused} onClose={() => setConfirming(false)} onConfirm={removeAndSubmit} />
    </div>
  );
};