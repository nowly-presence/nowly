"use client";

import { useSessionUser } from "@/features/account/components/session-provider";
import { downloadAnnouncementImage, publishAnnouncementNow, type SubmissionAnnouncement } from "@/features/account/lib/submission-api";
import { Frame } from "@/features/shell/components/frame";
import { downloadPresenceAnnouncementImage, publishPresenceAnnouncementNow, schedulePresenceAnnouncement } from "@/features/staff/api";
import { Button, Spinner } from "@nowly/ui";
import { RiDownload2Line, RiSendPlaneLine } from "@nowly/ui/icons";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

type AnnouncementSource = {
  kind: "submission";
  id: string;
} | {
  kind: "presence";
  slug: string;
};

export const AnnouncementPanel = ({ source, slug, announcement, onChanged }: {
  source: AnnouncementSource;
  slug: string;
  announcement: SubmissionAnnouncement | null;
  onChanged: () => void | Promise<void>;
}) => {
  const t = useTranslations("staff");
  const format = useFormatter();
  const user = useSessionUser();
  const joined = user.capabilities.includes("publish");
  const [busy, setBusy] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const canSchedule = source.kind === "presence" && announcement === null;

  const run = (action: () => Promise<unknown>): void => {
    setBusy(true);
    setFailed(false);
    action()
      .then(async () => {
        await onChanged();
      })
      .catch(() => setFailed(true))
      .finally(() => setBusy(false));
  };

  const onDownload = (): void => {
    setImageBusy(true);
    setFailed(false);
    const filename = `${slug}-announcement.png`;
    const action =
      source.kind === "submission"
        ? downloadAnnouncementImage(source.id, filename)
        : downloadPresenceAnnouncementImage(source.slug, filename);

    action.catch(() => setFailed(true)).finally(() => setImageBusy(false));
  };

  const onPublishNow = (): void => {
    if (!announcement) return;

    run(() =>
      source.kind === "submission"
        ? publishAnnouncementNow(source.id)
        : publishPresenceAnnouncementNow(source.slug)
    );
  };

  const onSchedule = (): void => {
    if (source.kind !== "presence") return;

    run(() => schedulePresenceAnnouncement(source.slug));
  };

  return (
    <Frame
      title={t("announcement-title")}
      description={t("announcement-description")}
      action={
        joined && announcement?.status === "scheduled" ? (
          <Button variant="secondary" disabled={busy} onClick={onPublishNow}>
            {t("announcement-publish-now")}
          </Button>
        ) : undefined
      }
    >
      {announcement ? (
        <p className="text-sm text-muted-foreground">
          {announcement.status === "sent"
            ? t("announcement-sent", {
                date: format.dateTime(new Date(announcement.sentAt ?? announcement.scheduledFor), {
                  dateStyle: "medium",
                  timeStyle: "short"
                })
              })
            : t("announcement-scheduled", {
                date: format.dateTime(new Date(announcement.scheduledFor), {
                  dateStyle: "medium",
                  timeStyle: "short"
                })
              })}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">{t("announcement-none")}</p>
      )}
      {joined ? (
        <div className="flex flex-col gap-2">
          {canSchedule ? (
            <Button variant="secondary" className="w-full" disabled={busy} onClick={onSchedule}>
              {busy ? <Spinner data-icon="inline-start" /> : <RiSendPlaneLine data-icon="inline-start" />}
              {t("announcement-schedule")}
            </Button>
          ) : null}
          <Button variant="outline" className="w-full" disabled={busy || imageBusy} onClick={onDownload}>
            {imageBusy ? <Spinner data-icon="inline-start" /> : <RiDownload2Line data-icon="inline-start" />}
            {t("announcement-download-image")}
          </Button>
        </div>
      ) : null}
      {failed ? <p className="text-sm text-destructive">{t("error")}</p> : null}
    </Frame>
  );
};