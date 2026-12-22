import { apiFetch as request, ensureOk } from "@/lib/api-client";

export type StaffNotificationKind = "submission_submitted" | "report_created" | "report_message";

export type StaffNotification = {
  id: string;
  kind: StaffNotificationKind;
  targetId: string;
  subject: string;
  actorName: string | null;
  preview: string | null;
  details: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
};

export type StaffNotifications = {
  items: StaffNotification[];
  unread: number;
};

export type PushSubscriptionPayload = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

const json = async <T>(response: Response): Promise<T> => (await ensureOk(response)).json() as Promise<T>;

export const fetchNotifications = (): Promise<StaffNotifications> => request("/admin/notifications").then((response) => json<StaffNotifications>(response));

export const markNotificationRead = (
  id: string
): Promise<{
  notification: StaffNotification;
}> => request(`/admin/notifications/${encodeURIComponent(id)}/read`, { method: "POST" }).then((response) => json(response));

export const markAllNotificationsRead = (): Promise<{
  updated: number;
}> => request("/admin/notifications/read-all", { method: "POST" }).then((response) => json(response));

export const fetchPushPublicKey = (): Promise<{
  publicKey: string | null;
}> => request("/admin/notifications/push/key").then((response) => json(response));

export const subscribePush = async (subscription: PushSubscriptionPayload, locale: string): Promise<void> => {
  await ensureOk(
    await request("/admin/notifications/push/subscribe", {
      method: "POST",
      body: JSON.stringify({ ...subscription, locale })
    })
  );
};

export const unsubscribePush = async (endpoint: string): Promise<void> => {
  await ensureOk(
    await request("/admin/notifications/push/subscribe", {
      method: "DELETE",
      body: JSON.stringify({ endpoint })
    })
  );
};