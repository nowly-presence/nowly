"use client";

import { notificationText } from "@/features/staff/notifications/format";
import { useStaffNotifications } from "@/features/staff/notifications/provider";
import { useRouter } from "@/i18n/navigation";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@nowly/ui";
import { RiNotification3Line } from "@nowly/ui/icons";
import { cn } from "@nowly/ui/utils";
import { useFormatter, useTranslations } from "next-intl";

const NOTIFICATION_PREVIEW_MAX = 120;

export const NotificationBell = () => {
  const t = useTranslations("staff");
  const format = useFormatter();
  const router = useRouter();
  const { items, unread, failed, ready, supported, permission, pushBusy, enableNotifications, markRead, markAllRead } = useStaffNotifications();
  const badge = unread > 99 ? "99+" : String(unread);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className="relative" aria-label={t("notifications-title")} />}>
        <RiNotification3Line className="size-4" />
        {unread > 0 ? (
          <span className="absolute -top-1 -right-1 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-medium text-primary-foreground">
            {badge}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-80 p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
          <span className="text-sm font-medium text-foreground">{t("notifications-title")}</span>
          <Button variant="ghost" size="sm" disabled={unread === 0} onClick={() => void markAllRead()}>
            {t("notifications-mark-all")}
          </Button>
        </div>
        {failed ? <p className="px-3 py-2 text-xs text-destructive">{t("error")}</p> : null}
        {!ready && !failed ? <p className="px-3 py-2 text-xs text-muted-foreground">{t("loading")}</p> : null}
        {ready && items.length === 0 ? <p className="px-3 py-3 text-xs text-muted-foreground">{t("notifications-empty")}</p> : null}
        {items.length > 0 ? (
          <div className="max-h-80 overflow-y-auto p-1">
            {items.map((item) => {
              const text = notificationText(item, t);
              const preview = text.body.length > NOTIFICATION_PREVIEW_MAX ? `${text.body.slice(0, NOTIFICATION_PREVIEW_MAX)}...` : text.body;
              return (
                <DropdownMenuItem
                  key={item.id}
                  className="flex-col items-start gap-0.5 whitespace-normal"
                  onClick={() => {
                    void markRead(item.id);
                    router.push(text.href);
                  }}
                >
                  <span className="flex w-full items-start gap-2">
                    <span aria-hidden className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", item.readAt ? "bg-transparent" : "bg-primary")} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{text.title}</span>
                      {preview ? <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{preview}</span> : null}
                      <span className="mt-1 block text-[11px] text-muted-foreground">
                        {format.dateTime(new Date(item.createdAt), {
                          dateStyle: "medium",
                          timeStyle: "short"
                        })}
                      </span>
                    </span>
                  </span>
                </DropdownMenuItem>
              );
            })}
          </div>
        ) : null}
        <div className="flex flex-col gap-2 border-t border-border px-3 py-2.5">
          {!supported ? <p className="text-xs text-muted-foreground">{t("notifications-unsupported")}</p> : null}
          {supported && permission === "denied" ? <p className="text-xs text-muted-foreground">{t("notifications-blocked")}</p> : null}
          {supported && permission === "granted" ? <p className="text-xs text-muted-foreground">{t("notifications-enabled")}</p> : null}
          {supported && permission === "default" ? (
            <>
              <p className="text-xs text-muted-foreground">{t("notifications-enable-description")}</p>
              <Button size="sm" disabled={pushBusy} onClick={() => void enableNotifications()}>
                {t("notifications-enable")}
              </Button>
            </>
          ) : null}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};