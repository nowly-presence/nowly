"use client";

import { useSessionUser } from "@/features/account/components/session-provider";
import { fetchReviewQueue } from "@/features/account/lib/submission-api";
import { fetchOpenPulls } from "@/features/staff/pulls/api";
import { SidebarShell, type SidebarItem } from "@/features/shell/components/sidebar-shell";
import { NotificationBell } from "@/features/staff/notifications/notification-bell";
import { StaffNotificationsProvider } from "@/features/staff/notifications/provider";
import { isActiveNavItem, visibleNavItems, type NavItem } from "@/features/staff/shell/navigation";
import { RiArrowLeftLine, RiBellLine, RiDashboardLine, RiFlagLine, RiForbidLine, RiGiftLine, RiGroupLine, RiHistoryLine, RiInboxLine, RiShapesLine, RiTicketLine, RiToggleLine, RiBarChartLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ComponentType, type PropsWithChildren } from "react";

const NAV_ICONS: Record<
  NavItem["key"],
  ComponentType<{
    className?: string;
  }>
> = {
  overview: RiDashboardLine,
  review: RiInboxLine,
  reports: RiFlagLine,
  presences: RiShapesLine,
  users: RiGroupLine,
  announcements: RiBellLine,
  cosmetics: RiGiftLine,
  blocks: RiForbidLine,
  flags: RiToggleLine,
  stats: RiBarChartLine,
  redeemCodes: RiTicketLine,
  audit: RiHistoryLine
};

export const ModerationShell = ({ children }: PropsWithChildren) => {
  const t = useTranslations("staff");
  const user = useSessionUser();
  const [pending, setPending] = useState<number | null>(null);

  useEffect(() => {
    if (!user.capabilities.includes("review")) return;

    Promise.all([
      fetchReviewQueue("pending"),
      fetchOpenPulls().catch(() => [])
    ])
      .then(([queue, pulls]) => setPending(queue.counts.pending + pulls.length))
      .catch(() => setPending(null));
  }, [user.capabilities]);

  const items: SidebarItem[] = visibleNavItems(user.capabilities).map((item) => ({
    href: item.href,
    label: t(`nav-${item.key}`),
    icon: NAV_ICONS[item.key],
    active: (pathname) => isActiveNavItem(pathname, item.href),
    count: item.key === "review" ? pending : null
  }));

  return (
    <StaffNotificationsProvider>
      <SidebarShell
        tag={t("badge")}
        navLabel={t("nav-label")}
        items={items}
        links={[
          {
            href: "/profile",
            label: t("back-to-account"),
            icon: RiArrowLeftLine
          }
        ]}
        headerAction={user.capabilities.includes("review") ? <NotificationBell /> : null}
      >
        {children}
      </SidebarShell>
    </StaffNotificationsProvider>
  );
};