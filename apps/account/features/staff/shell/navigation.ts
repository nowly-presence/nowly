import type { AdminCapability } from "@nowly/shared";

export type NavItem = {
  href:
    | "/moderation"
    | "/moderation/review"
    | "/moderation/reports"
    | "/moderation/presences"
    | "/moderation/users"
    | "/moderation/announcements"
    | "/moderation/audit"
    | "/moderation/cosmetics"
    | "/moderation/blocks"
    | "/moderation/flags"
    | "/moderation/stats"
    | "/moderation/redeem-codes";
  key: "overview" | "review" | "reports" | "presences" | "users" | "announcements" | "cosmetics" | "blocks" | "flags" | "stats" | "redeemCodes" | "audit";
  capability: AdminCapability;
};

export const NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/moderation",
    key: "overview",
    capability: "review"
  },
  {
    href: "/moderation/review",
    key: "review",
    capability: "review"
  },
  {
    href: "/moderation/reports",
    key: "reports",
    capability: "review"
  },
  {
    href: "/moderation/presences",
    key: "presences",
    capability: "publish"
  },
  {
    href: "/moderation/users",
    key: "users",
    capability: "manage"
  },
  {
    href: "/moderation/announcements",
    key: "announcements",
    capability: "announce"
  },
  {
    href: "/moderation/cosmetics",
    key: "cosmetics",
    capability: "cosmetics"
  },
  {
    href: "/moderation/blocks",
    key: "blocks",
    capability: "manage"
  },
  {
    href: "/moderation/flags",
    key: "flags",
    capability: "manage"
  },
  {
    href: "/moderation/stats",
    key: "stats",
    capability: "manage"
  },
  {
    href: "/moderation/redeem-codes",
    key: "redeemCodes",
    capability: "manage"
  },
  {
    href: "/moderation/audit",
    key: "audit",
    capability: "manage"
  }
];

export const visibleNavItems = (capabilities: readonly string[]): NavItem[] => NAV_ITEMS.filter((item) => capabilities.includes(item.capability));

export const hasModerationAccess = (capabilities: readonly string[]): boolean => visibleNavItems(capabilities).length > 0;

export const isActiveNavItem = (pathname: string, href: string): boolean => (href === "/moderation" ? pathname === href : pathname.startsWith(href));

export const submissionHref = (id: string): string => `/moderation/review/${encodeURIComponent(id)}`;