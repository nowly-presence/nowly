"use client";

import { translateReportMessage, type ReportMessage } from "@/features/staff/reports/api";
import { Avatar, AvatarFallback, AvatarImage, Badge } from "@nowly/ui";
import { RiLockLine, RiTranslate2 } from "@nowly/ui/icons";
import { cn } from "@nowly/ui/utils";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  reportId: string;
  messages: ReportMessage[];
  selfName: string;
  newMessageIds?: ReadonlySet<string>;
  onNote: (message: ReportMessage) => void;
};

const NoteBubble = ({ note }: {
  note: ReportMessage;
}) => {
  const t = useTranslations("staff");

  return (
    <div className="rounded-lg border border-dashed border-border bg-muted/40 px-3 py-2 text-sm">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <RiLockLine className="size-3" />
        {[
          t("reports-note-badge"),
          note.authorName ?? t("reports-team")
        ].join(", ")}
      </p>
      <p className="mt-1 whitespace-pre-wrap text-foreground/85">{note.body}</p>
    </div>
  );
};

const MessageBubble = ({ reportId, message, selfName, attached, onNote }: {
  reportId: string;
  message: ReportMessage;
  selfName: string;
  attached: ReportMessage[];
  onNote: (message: ReportMessage) => void;
}) => {
  const t = useTranslations("staff");
  const format = useFormatter();
  const locale = useLocale();
  const [translated, setTranslated] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translateFailed, setTranslateFailed] = useState(false);
  const staff = message.authorRole === "staff";
  const own = staff && message.authorName === selfName;
  const name = own ? t("reports-you") : staff ? (message.authorName ?? t("reports-team")) : (message.authorName ?? t("reports-anonymous"));
  const role = message.authorStaffRole === "admin" ? t("reports-role-admin") : message.authorStaffRole === "moderator" ? t("reports-role-moderator") : null;
  const canTranslate = message.body.trim().length > 0;
  const body = translated !== null && !showOriginal ? translated : message.body;
  const actionVisible = translating || translated !== null || translateFailed;

  const toggleTranslation = async (): Promise<void> => {
    if (translated !== null) {
      setShowOriginal((current) => !current);
      return;
    }

    if (!canTranslate || translating) return;

    setTranslating(true);
    setTranslateFailed(false);

    try {
      setTranslated(await translateReportMessage(reportId, message.id, locale));
      setShowOriginal(false);
    } catch {
      setTranslateFailed(true);
    } finally {
      setTranslating(false);
    }
  };

  return (
    <div className={cn("group flex gap-3", own ? "flex-row-reverse" : "")}>
      <Avatar className="size-8 shrink-0">
        {message.authorAvatar ? <AvatarImage src={message.authorAvatar} alt="" /> : null}
        <AvatarFallback>{name.slice(0, 1).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className={cn("flex min-w-0 max-w-[80%] flex-col gap-1.5", own ? "items-end" : "items-start")}>
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{name}</span>
          {role ? <Badge variant="secondary">{role}</Badge> : null}
          {format.dateTime(new Date(message.createdAt), {
            dateStyle: "medium",
            timeStyle: "short"
          })}
        </p>
        <div className={cn("rounded-lg px-3 py-2 text-sm", own ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
          {body ? <p className="whitespace-pre-wrap break-words">{body}</p> : null}
          {message.attachments.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {message.attachments.map((url) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  <img src={url} alt="" className="max-h-40 rounded-md" />
                </a>
              ))}
            </div>
          ) : null}
        </div>
        {translateFailed ? <p className="text-xs text-destructive">{t("reports-translate-error")}</p> : null}
        {message.choices ? (
          <ul className="flex flex-wrap gap-1.5">
            {message.choices.map((choice) => (
              <li key={choice}>
                <Badge variant="outline">{choice}</Badge>
              </li>
            ))}
          </ul>
        ) : null}
        {attached.map((note) => (
          <NoteBubble key={note.id} note={note} />
        ))}
        <div
          className={cn(
            "flex flex-wrap items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100",
            actionVisible && "opacity-100"
          )}
        >
          {canTranslate ? (
            <button
              type="button"
              disabled={translating}
              onClick={() => void toggleTranslation()}
              className="flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
            >
              <RiTranslate2 className="size-3" />
              {translating
                ? t("reports-translating")
                : translated !== null
                  ? t(showOriginal ? "reports-translate" : "reports-show-original")
                  : t("reports-translate")}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onNote(message)}
            className="flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <RiLockLine className="size-3" />
            {t("reports-add-note")}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ReportThread = ({ reportId, messages, selfName, newMessageIds, onNote }: Props) => {
  const t = useTranslations("staff");
  const endRef = useRef<HTMLDivElement>(null);
  const targets = new Set(messages.filter((message) => message.kind !== "note").map((message) => message.id));
  const notes = new Map<string, ReportMessage[]>();

  for (const message of messages) {
    if (message.kind !== "note" || !message.answerTo || !targets.has(message.answerTo)) continue;

    notes.set(message.answerTo, [...(notes.get(message.answerTo) ?? []), message]);
  }

  const firstNewId = messages.find((message) => newMessageIds?.has(message.id))?.id ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  return (
    <div className="flex flex-col gap-4" role="log" aria-live="polite">
      {messages.map((message) => {
        let content: ReactNode = null;

        if (message.kind === "status_change" && message.statusTo) {
          content = (
            <p className="text-center text-xs text-muted-foreground">{t("reports-status-changed", { status: t(`reports-status-${message.statusTo}`) })}</p>
          );
        } else if (message.authorRole !== "system") {
          if (message.kind === "note") {
            if (!message.answerTo || !targets.has(message.answerTo)) content = <NoteBubble note={message} />;
          } else {
            content = <MessageBubble reportId={reportId} message={message} selfName={selfName} attached={notes.get(message.id) ?? []} onNote={onNote} />;
          }
        }

        return (
          <Fragment key={message.id}>
            {message.id === firstNewId ? (
              <div role="status" className="flex items-center gap-2 text-xs font-medium text-primary">
                <span className="h-px flex-1 bg-primary/30" />
                <span>{t("reports-new-messages")}</span>
                <span className="h-px flex-1 bg-primary/30" />
              </div>
            ) : null}
            {content}
          </Fragment>
        );
      })}
      <div ref={endRef} />
    </div>
  );
};