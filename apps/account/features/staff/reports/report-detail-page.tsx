"use client";

import { useSessionUser } from "@/features/account/components/session-provider";
import { PageHeader } from "@/features/shell/components/page-header";
import { assignReport, deleteReport, fetchReport, sendReportMessage, type ReportMessage, type ReportSend } from "@/features/staff/reports/api";
import { readableName } from "@/features/staff/reports/readable-name";
import { ReportComposer } from "@/features/staff/reports/report-composer";
import { ReportStatusBadge } from "@/features/staff/reports/report-status-badge";
import { ReportThread } from "@/features/staff/reports/report-thread";
import { useReportPoll } from "@/features/staff/reports/use-report-poll";
import { Link, useRouter } from "@/i18n/navigation";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, Button } from "@nowly/ui";
import { RiArrowLeftLine, RiDeleteBinLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

export const ReportDetailPage = ({ id }: {
  id: string;
}) => {
  const t = useTranslations("staff");
  const user = useSessionUser();
  const router = useRouter();
  const load = useCallback(() => fetchReport(id), [id]);
  const { data: report, failed, reload } = useReportPoll(load);
  const [noteTarget, setNoteTarget] = useState<ReportMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [newMessageIds, setNewMessageIds] = useState<ReadonlySet<string>>(new Set());
  const known = useRef<{
    reportId: string;
    ids: Set<string>;
  } | null>(null);
  const mine = report?.assigneeId === user.id;

  useEffect(() => {
    if (!report) return;

    const ids = new Set(report.messages.map((message) => message.id));

    const current = known.current;

    if (!current || current.reportId !== report.id) {
      known.current = {
        reportId: report.id,
        ids
      };
      setNewMessageIds(new Set());
      return;
    }

    const fresh = report.messages.filter((message) => !current.ids.has(message.id) && !(message.authorRole === "staff" && message.authorName === user.name));

    for (const id of ids) current.ids.add(id);

    if (fresh.length > 0) setNewMessageIds((current) => new Set([...current, ...fresh.map((message) => message.id)]));
  }, [report, user.name]);

  const send = async (input: ReportSend): Promise<boolean> => {
    setBusy(true);
    setSendFailed(false);

    try {
      await sendReportMessage(id, input);
      await reload();
      setNewMessageIds(new Set());
      return true;
    } catch {
      setSendFailed(true);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const toggleAssignee = (): void => {
    setBusy(true);
    assignReport(id, mine ? null : user.id)
      .then(reload)
      .catch(() => setSendFailed(true))
      .finally(() => setBusy(false));
  };

  const remove = (): void => {
    setConfirmDelete(false);
    setBusy(true);
    deleteReport(id)
      .then(() => router.push("/moderation/reports"))
      .catch(() => {
        setSendFailed(true);
        setBusy(false);
      });
  };

  return (
    <>
      <Link href="/moderation/reports" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <RiArrowLeftLine className="size-4" />
        {t("reports-back")}
      </Link>
      <PageHeader
        title={report ? `${readableName(report.slug)}, ${report.reporterLabel}` : t("reports-title")}
        description={report ? t(`reports-status-${report.status}`) : t("loading")}
      >
        {report ? <ReportStatusBadge status={report.status} /> : null}
        {report ? (
          <Button variant="outline" size="sm" disabled={busy} onClick={toggleAssignee}>
            {mine ? t("reports-unassign") : t("reports-assign-me")}
          </Button>
        ) : null}
        {report && user.capabilities.includes("manage") ? (
          <Button variant="outline" size="sm" disabled={busy} onClick={() => setConfirmDelete(true)}>
            <RiDeleteBinLine />
            {t("reports-delete")}
          </Button>
        ) : null}
      </PageHeader>
      <div className="flex max-w-3xl flex-col gap-6">
        {failed && !report ? <p className="text-sm text-destructive">{t("error")}</p> : null}
        {report ? (
          <>
            <ReportThread reportId={report.id} messages={report.messages} selfName={user.name} newMessageIds={newMessageIds} onNote={setNoteTarget} />
            <div className="sticky bottom-0 bg-background pt-2 pb-4">
              {sendFailed ? <p className="mb-2 text-xs text-destructive">{t("reports-send-error")}</p> : null}
              <ReportComposer
                key={report.status}
                status={report.status}
                reporterLabel={report.reporterLabel}
                busy={busy}
                noteTarget={noteTarget}
                onClearNote={() => setNoteTarget(null)}
                onSend={send}
              />
            </div>
          </>
        ) : null}
      </div>
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("reports-delete-title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("reports-delete-description")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("peek-cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>
              {t("reports-delete-confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};