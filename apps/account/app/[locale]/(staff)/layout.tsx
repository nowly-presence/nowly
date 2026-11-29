import { SessionProvider } from "@/features/account/components/session-provider";
import { ModerationShell } from "@/features/staff/shell/moderation-shell";
import { hasModerationAccess } from "@/features/staff/shell/navigation";
import { redirect } from "@/i18n/navigation";
import { readServerSession } from "@/lib/server-session";
import { getLocale } from "next-intl/server";
import type { PropsWithChildren } from "react";

const StaffLayout = async ({ children }: PropsWithChildren) => {
  const [user, locale] = await Promise.all([
    readServerSession(),
    getLocale()
  ]);

  if (!user) return redirect({
    href: "/sign-in",
    locale
  });

  if (!hasModerationAccess(user.capabilities)) return redirect({
    href: "/profile",
    locale
  });

  return (
    <SessionProvider user={user}>
      <ModerationShell>{children}</ModerationShell>
    </SessionProvider>
  );
};

export default StaffLayout;