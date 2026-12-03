"use client";

import type { ReportMessage } from "@/features/staff/reports/api";
import { Avatar, AvatarFallback, AvatarImage, Badge } from "@nowly/ui";
import { RiLockLine } from "@nowly/ui/icons";
import { cn } from "@nowly/ui/utils";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

type Props = {
  messages: ReportMessage[];
  selfName: string;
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

export const ReportThread = ({ messages, selfName, onNote }: Props) => {
  const t = useTranslations("staff");
  const format = useFormatter();
  const endRef = useRef<HTMLDivElement>(null);
  const targets = new Set(messages.filter((message) => message.kind !== "note").map((message) => message.id));
  const notes = new Map<string, ReportMessage[]>();

  for (const message of messages) {
    if (message.kind !== "note" || !message.answerTo || !targets.has(message.answerTo)) continue;

    notes.set(message.answerTo, [...(notes.get(message.answerTo) ?? []), message]);
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  return (
    <div className="flex flex-col gap-4" role="log" aria-live="polite">
      {messages.map((message) => {
        if (message.kind === "status_change" && message.statusTo) {
          return (
            <p key={message.id} className="text-center text-xs text-muted-foreground">
              {t("reports-status-changed", { status: t(`reports-status-${message.statusTo}`) })}
            </p>
          );
        }

        if (message.authorRole === "system") return null;

        if (message.kind === "note") {
          if (message.answerTo && targets.has(message.answerTo)) return null;

          return <NoteBubble key={message.id} note={message} />;
        }

        const staff = message.authorRole === "staff";
        const own = staff && message.authorName === selfName;
        const name = own ? t("reports-you") : staff ? (message.authorName ?? t("reports-team")) : (message.authorName ?? t("reports-anonymous"));
        const role =
          message.authorStaffRole === "admin" ? t("reports-role-admin") : message.authorStaffRole === "moderator" ? t("reports-role-moderator") : null;
        const attached = notes.get(message.id) ?? [];

        return (
          <div key={message.id} className={cn("group flex gap-3", own ? "flex-row-reverse" : "")}>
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
                {message.body ? <p className="whitespace-pre-wrap break-words">{message.body}</p> : null}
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
              <button
                type="button"
                onClick={() => onNote(message)}
                className="flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100"
              >
                <RiLockLine className="size-3" />
                {t("reports-add-note")}
              </button>
            </div>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
};