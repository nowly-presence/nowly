"use client";

import { useSessionUser } from "@/features/account/components/session-provider";
import { notificationText } from "@/features/staff/notifications/format";
import { fetchNotifications, fetchPushPublicKey, markAllNotificationsRead, markNotificationRead, subscribePush, type PushSubscriptionPayload, type StaffNotification } from "@/features/staff/notifications/api";
import { useRouter } from "@/i18n/navigation";
import { BRAND_FAVICON_192 } from "@nowly/ui/brand";
import { toast, Toaster } from "@nowly/ui";
import { useLocale, useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from "react";

const POLL_MS = 30_000;

type StaffNotificationsContextValue = {
  items: StaffNotification[];
  unread: number;
  failed: boolean;
  ready: boolean;
  lastEventAt: number;
  supported: boolean;
  permission: NotificationPermission;
  pushActive: boolean;
  pushBusy: boolean;
  enableNotifications: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  reload: () => Promise<void>;
};

const StaffNotificationsContext = createContext<StaffNotificationsContextValue | null>(null);

const supportsNotifications = (): boolean => typeof Notification !== "undefined";

const pushPayload = (subscription: PushSubscription): PushSubscriptionPayload | null => {
  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;

  if (!p256dh || !auth) return null;

  return {
    endpoint: subscription.endpoint,
    keys: { p256dh, auth }
  };
};

const urlBase64ToUint8Array = (value: string): Uint8Array<ArrayBuffer> => {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const normalized = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(normalized);
  const output = new Uint8Array(new ArrayBuffer(raw.length));

  for (let index = 0; index < raw.length; index += 1) output[index] = raw.charCodeAt(index);

  return output;
};

export const StaffNotificationsProvider = ({ children }: PropsWithChildren) => {
  const user = useSessionUser();
  const t = useTranslations("staff");
  const locale = useLocale();
  const router = useRouter();
  const enabled = user.capabilities.includes("review");
  const [items, setItems] = useState<StaffNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [lastEventAt, setLastEventAt] = useState(0);
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [pushActive, setPushActive] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const seenRef = useRef<Set<string> | null>(null);
  const pushActiveRef = useRef(false);

  useEffect(() => {
    pushActiveRef.current = pushActive;
  }, [pushActive]);

  const announce = useCallback((notification: StaffNotification): void => {
    const text = notificationText(notification, t);
    toast(text.title, {
      description: text.body || undefined,
      action: {
        label: t("notifications-open"),
        onClick: () => router.push(text.href)
      }
    });

    if (pushActiveRef.current || !supportsNotifications() || Notification.permission !== "granted") return;
    if (document.visibilityState === "visible") return;

    const browser = new Notification(text.title, {
      body: text.body,
      tag: notification.id,
      icon: BRAND_FAVICON_192
    });
    browser.onclick = () => {
      window.focus();
      router.push(text.href);
      browser.close();
    };
  }, [router, t]);

  const reload = useCallback(async (): Promise<void> => {
    if (!enabled) return;

    try {
      const result = await fetchNotifications();
      setItems(result.items);
      setUnread(result.unread);
      setFailed(false);
      setReady(true);

      if (seenRef.current === null) {
        seenRef.current = new Set(result.items.map((item) => item.id));
        return;
      }

      const seen = seenRef.current;
      const fresh = result.items.filter((item) => !seen.has(item.id));

      for (const item of result.items) seen.add(item.id);

      if (fresh.length > 0) {
        setLastEventAt(Date.now());

        for (const item of fresh) announce(item);
      }
    } catch {
      setFailed(true);
      setReady(true);
    }
  }, [announce, enabled]);

  useEffect(() => {
    if (!enabled) return;

    void reload();
    const timer = window.setInterval(() => void reload(), POLL_MS);
    const onVisibility = (): void => {
      if (document.visibilityState === "visible") void reload();
    };

    window.addEventListener("focus", onVisibility);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onVisibility);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, reload]);

  useEffect(() => {
    setSupported(supportsNotifications());
    if (supportsNotifications()) setPermission(Notification.permission);
  }, []);

  useEffect(() => {
    if (!enabled || !supportsNotifications() || Notification.permission !== "granted" || !("serviceWorker" in navigator)) return;

    let cancelled = false;
    void (async () => {
      const key = await fetchPushPublicKey()
        .then((response) => response.publicKey)
        .catch(() => null);

      if (!key || cancelled) return;

      const registration = await navigator.serviceWorker.register("/sw.js").catch(() => null);

      if (!registration || cancelled) return;

      const subscription = await registration.pushManager.getSubscription().catch(() => null);

      if (!subscription || cancelled) return;

      const payload = pushPayload(subscription);

      if (!payload) return;

      setPushActive(true);
      await subscribePush(payload, locale).catch(() => undefined);
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, locale]);

  const enableNotifications = useCallback(async (): Promise<void> => {
    if (!supportsNotifications() || pushBusy) return;

    setPushBusy(true);

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result !== "granted" || !("serviceWorker" in navigator)) return;

      const registration = await navigator.serviceWorker.register("/sw.js");

      const key = await fetchPushPublicKey()
        .then((response) => response.publicKey)
        .catch(() => null);

      if (!key) return;

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key)
        });
      }

      const payload = pushPayload(subscription);

      if (!payload) return;

      await subscribePush(payload, locale);
      setPushActive(true);
    } catch {
      setPushActive(false);
    } finally {
      setPushBusy(false);
    }
  }, [locale, pushBusy]);

  const markRead = useCallback(async (id: string): Promise<void> => {
    try {
      await markNotificationRead(id);
      await reload();
    } catch {
      setFailed(true);
    }
  }, [reload]);

  const markAllRead = useCallback(async (): Promise<void> => {
    try {
      await markAllNotificationsRead();
      await reload();
    } catch {
      setFailed(true);
    }
  }, [reload]);

  const value = useMemo<StaffNotificationsContextValue>(() => ({
    items,
    unread,
    failed,
    ready,
    lastEventAt,
    supported,
    permission,
    pushActive,
    pushBusy,
    enableNotifications,
    markRead,
    markAllRead,
    reload
  }), [enableNotifications, failed, items, lastEventAt, markAllRead, markRead, permission, pushActive, pushBusy, ready, reload, supported, unread]);

  return (
    <StaffNotificationsContext value={value}>
      {children}
      <Toaster position="bottom-right" />
    </StaffNotificationsContext>
  );
};

export const useStaffNotifications = (): StaffNotificationsContextValue => {
  const context = useContext(StaffNotificationsContext);

  if (!context) throw new Error("STAFF_NOTIFICATIONS_MISSING");

  return context;
};