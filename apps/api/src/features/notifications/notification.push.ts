import { getDb } from "@/db/client";
import type { DeliveredNotification, StaffNotificationView } from "@/features/notifications/notification.service";
import { FALLBACK_LOCALE, isValidLocale, LOCALE_SHORT_MAP, type LocaleString } from "@nowly/locales";
import { loadAccountMessages } from "@nowly/locales/messages/account";
import { pushSubscription } from "@nowly/database/schema/notification";
import { serverEnv } from "@nowly/env/server";
import { and, eq, inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { sendNotification } from "web-push";

const PUSH_TTL_SECONDS = 86_400;
const STALE_STATUS_CODES = [404, 410];

export type PushSubscriptionInput = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  locale?: string;
};

type StaffMessages = Record<string, string>;

const interpolate = (template: string, values: Record<string, string>): string => template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");

const asStaffMessages = (messages: Record<string, unknown>): StaffMessages => {
  const staff = messages.staff;
  return typeof staff === "object" && staff !== null ? (staff as StaffMessages) : {};
};

export const pushPublicKey = (): string | null => (serverEnv.VAPID_PUBLIC_KEY && serverEnv.VAPID_PRIVATE_KEY ? serverEnv.VAPID_PUBLIC_KEY : null);

export const normalizePushLocale = (locale: string | undefined): LocaleString => (locale && isValidLocale(locale) ? locale : FALLBACK_LOCALE);

export const savePushSubscription = async (userId: string, input: PushSubscriptionInput): Promise<void> => {
  const db = getDb();
  const now = new Date();
  const locale = normalizePushLocale(input.locale);

  await db
    .insert(pushSubscription)
    .values({
      id: randomUUID(),
      userId,
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      locale
    })
    .onConflictDoUpdate({
      target: pushSubscription.endpoint,
      set: {
        userId,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        locale,
        updatedAt: now
      }
    });
};

export const removePushSubscription = async (userId: string, endpoint: string): Promise<void> => {
  await getDb()
    .delete(pushSubscription)
    .where(and(eq(pushSubscription.userId, userId), eq(pushSubscription.endpoint, endpoint)));
};

const pathFor = (notification: StaffNotificationView): string =>
  notification.kind === "submission_submitted"
    ? `/moderation/review/${encodeURIComponent(notification.targetId)}`
    : `/moderation/reports/${encodeURIComponent(notification.targetId)}`;

const textFor = (staff: StaffMessages, notification: StaffNotificationView): {
  title: string;
  body: string;
} => {
  if (notification.kind === "submission_submitted") {
    const update = notification.details.submissionKind === "update";
    return {
      title: interpolate(staff[update ? "notification-submission-update-title" : "notification-submission-create-title"] ?? "", { name: notification.subject }),
      body: interpolate(staff["notification-submission-body"] ?? "", { author: notification.actorName ?? "" })
    };
  }

  const titleKey = notification.kind === "report_created" ? "notification-report-created-title" : "notification-report-message-title";
  const title = interpolate(staff[titleKey] ?? "", { name: notification.subject });
  const preview = notification.preview?.trim() ?? "";
  const body = preview
    ? interpolate(staff["notification-report-body"] ?? "", {
        author: notification.actorName ?? "",
        preview
      })
    : (notification.actorName ?? "");

  return { title, body };
};

const payloadFor = async (locale: LocaleString, notification: StaffNotificationView) => {
  const messages = await loadAccountMessages(locale);

  const staff = asStaffMessages(messages);
  const text = textFor(staff, notification);
  const prefix = locale === FALLBACK_LOCALE ? "" : `/${LOCALE_SHORT_MAP[locale]}`;
  const url = `${serverEnv.ACCOUNT_URL.replace(/\/$/, "")}${prefix}${pathFor(notification)}`;

  return JSON.stringify({
    id: notification.id,
    title: text.title,
    body: text.body,
    url
  });
};

export const sendPushNotifications = async (entries: readonly DeliveredNotification[]): Promise<void> => {
  if (entries.length === 0 || !pushPublicKey() || !serverEnv.VAPID_PRIVATE_KEY) return;

  const db = getDb();
  const userIds = [...new Set(entries.map((entry) => entry.userId))];
  const subscriptions = await db.select().from(pushSubscription).where(inArray(pushSubscription.userId, userIds));

  if (subscriptions.length === 0) return;

  const byUser = new Map<string, typeof subscriptions>();

  for (const subscription of subscriptions) byUser.set(subscription.userId, [...(byUser.get(subscription.userId) ?? []), subscription]);

  const vapidDetails = {
    subject: serverEnv.VAPID_SUBJECT,
    publicKey: serverEnv.VAPID_PUBLIC_KEY ?? "",
    privateKey: serverEnv.VAPID_PRIVATE_KEY
  };

  await Promise.allSettled(
    entries.flatMap((entry) =>
      (byUser.get(entry.userId) ?? []).map(async (subscription) => {
        const locale = normalizePushLocale(subscription.locale);
        const payload = await payloadFor(locale, entry.notification);

        try {
          await sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: subscription.p256dh,
                auth: subscription.auth
              }
            },
            payload,
            {
              vapidDetails,
              TTL: PUSH_TTL_SECONDS,
              urgency: "high"
            }
          );
        } catch (error) {
          const statusCode = typeof error === "object" && error !== null && "statusCode" in error ? Number(error.statusCode) : null;

          if (statusCode !== null && STALE_STATUS_CODES.includes(statusCode)) {
            await db.delete(pushSubscription).where(eq(pushSubscription.id, subscription.id));
            return;
          }

          throw error;
        }
      })
    )
  );
};