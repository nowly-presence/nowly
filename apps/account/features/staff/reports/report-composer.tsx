"use client";

import { REPORT_ATTACHMENTS_MAX, REPORT_ATTACHMENT_MAX_BYTES, REPORT_MESSAGE_MAX_LENGTH, REPORT_STATUSES, type ReportMessage, type ReportSend, type ReportStatus } from "@/features/staff/reports/api";
import { ReportAskDialog } from "@/features/staff/reports/report-ask-dialog";
import { Button, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, Spinner, Textarea } from "@nowly/ui";
import { RiCloseLine, RiImageAddLine, RiLockLine, RiQuestionLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

type Props = {
  status: ReportStatus;
  reporterLabel: string;
  busy: boolean;
  noteTarget: ReportMessage | null;
  onClearNote: () => void;
  onSend: (input: ReportSend) => Promise<boolean>;
};

const EXCERPT_MAX = 60;
const ACCEPTED_TYPES = ["image/png", "image/jpeg"];

const excerpt = (body: string): string => (body.length > EXCERPT_MAX ? `${body.slice(0, EXCERPT_MAX)}...` : body);

const readDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export const ReportComposer = ({ status, reporterLabel, busy, noteTarget, onClearNote, onSend }: Props) => {
  const t = useTranslations("staff");
  const fileInput = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [target, setTarget] = useState<ReportStatus>(status);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  const [attachFailed, setAttachFailed] = useState(false);
  const noting = noteTarget !== null;
  const statusChanged = !noting && target !== status;
  const message = text.trim();
  const canSend = noting ? message.length > 0 : message.length > 0 || statusChanged || attachments.length > 0;

  const attach = async (files: FileList | null): Promise<void> => {
    const accepted = Array.from(files ?? []).filter((file) => ACCEPTED_TYPES.includes(file.type) && file.size <= REPORT_ATTACHMENT_MAX_BYTES);
    setAttachFailed(accepted.length < (files?.length ?? 0));
    const urls = await Promise.all(accepted.map(readDataUrl));
    setAttachments((current) => [...current, ...urls].slice(0, REPORT_ATTACHMENTS_MAX));

    if (fileInput.current) fileInput.current.value = "";
  };

  const send = async (): Promise<void> => {
    const sent = await onSend(
      noteTarget
        ? { message, visibility: "internal", noteOn: noteTarget.id }
        : { message, visibility: "public", ...(attachments.length > 0 ? { attachments } : {}), ...(statusChanged ? { statusTo: target } : {}) }
    );

    if (!sent) return;

    setText("");
    setAttachments([]);
    onClearNote();
  };

  const statuses = REPORT_STATUSES.map((entry) => ({
    value: entry,
    label: t(`reports-status-${entry}`)
  }));

  return (
    <div className="flex flex-col gap-2">
      {noteTarget ? (
        <div className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs text-muted-foreground">
          <RiLockLine className="size-3.5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{t("reports-note-on", { text: excerpt(noteTarget.body) })}</span>
          <button type="button" aria-label={t("peek-cancel")} onClick={onClearNote} className="shrink-0 hover:text-foreground">
            <RiCloseLine className="size-4" />
          </button>
        </div>
      ) : null}
      <Textarea
        value={text}
        maxLength={REPORT_MESSAGE_MAX_LENGTH}
        onChange={(event) => setText(event.target.value)}
        placeholder={noting ? t("reports-note-placeholder") : t("reports-reply-placeholder", { name: reporterLabel })}
        aria-label={noting ? t("reports-note-placeholder") : t("reports-reply-placeholder", { name: reporterLabel })}
        className="min-h-24"
      />
      {attachments.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {attachments.map((url, index) => (
            <div key={url.slice(-32) + index} className="relative">
              <img src={url} alt="" className="h-16 rounded-md" />
              <button
                type="button"
                aria-label={t("reports-attach-remove")}
                onClick={() => setAttachments((current) => current.filter((_, position) => position !== index))}
                className="absolute -top-1.5 -right-1.5 rounded-full border border-border bg-background p-0.5"
              >
                <RiCloseLine className="size-3" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
      {attachFailed ? <p className="text-xs text-destructive">{t("reports-attach-hint")}</p> : null}
      <div className="flex flex-wrap items-center gap-2">
        {noting ? null : (
          <>
            <Select items={statuses} value={target} onValueChange={(value) => value && setTarget(value as ReportStatus)}>
              <SelectTrigger className="w-44" aria-label={t("reports-status-label")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectGroup>
                  {statuses.map((entry) => (
                    <SelectItem key={entry.value} value={entry.value}>
                      {entry.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <input ref={fileInput} type="file" accept={ACCEPTED_TYPES.join(",")} multiple hidden onChange={(event) => void attach(event.target.files)} />
            <Button
              variant="outline"
              size="icon"
              aria-label={t("reports-attach")}
              disabled={attachments.length >= REPORT_ATTACHMENTS_MAX}
              onClick={() => fileInput.current?.click()}
            >
              <RiImageAddLine />
            </Button>
            <Button variant="outline" onClick={() => setAsking(true)}>
              <RiQuestionLine />
              {t("reports-ask")}
            </Button>
          </>
        )}
        <Button className="ml-auto" disabled={busy || !canSend} onClick={() => void send()}>
          {busy ? <Spinner /> : null}
          {t("reports-send")}
        </Button>
      </div>
      <ReportAskDialog
        open={asking}
        busy={busy}
        onClose={() => setAsking(false)}
        onSend={(question, choices) =>
          onSend({
            message: question,
            visibility: "public",
            choices
          })
        }
      />
    </div>
  );
};