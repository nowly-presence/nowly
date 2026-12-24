import { submissionHref } from "@/features/staff/shell/navigation";
import type { StaffNotification } from "@/features/staff/notifications/api";

type Translate = (key: string, values?: Record<string, string>) => string;

export type StaffNotificationText = {
  title: string;
  body: string;
  href: string;
};

const reportHref = (id: string): string => `/moderation/reports/${encodeURIComponent(id)}`;

export const notificationText = (notification: StaffNotification, t: Translate): StaffNotificationText => {
  if (notification.kind === "submission_submitted") {
    const update = notification.details.submissionKind === "update";
    return {
      title: t(update ? "notification-submission-update-title" : "notification-submission-create-title", { name: notification.subject }),
      body: t("notification-submission-body", { author: notification.actorName ?? "" }),
      href: submissionHref(notification.targetId)
    };
  }

  const preview = notification.preview?.replace(/\s+/g, " ").trim() ?? "";
  const author = notification.actorName ?? "";
  return {
    title: t(notification.kind === "report_created" ? "notification-report-created-title" : "notification-report-message-title", {
      name: notification.subject
    }),
    body: preview ? t("notification-report-body", { author, preview }) : author,
    href: reportHref(notification.targetId)
  };
};