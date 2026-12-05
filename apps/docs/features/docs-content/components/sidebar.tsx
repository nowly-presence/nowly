"use client";

import { useSidebar } from "@/components/sidebar-context";
import { SearchTrigger } from "@/features/docs-content/components/search-trigger";
import { Link, usePathname } from "@/i18n/navigation";
import { docHref } from "@/features/docs-content/lib/href";
import type { DocNavigationItem } from "@/features/docs-content/lib/types";
import { cn, Sheet, SheetContent, SheetDescription, SheetTitle } from "@nowly/ui";
import { useTranslations } from "next-intl";
import type { FC } from "react";

type AppSidebarProps = {
  items: DocNavigationItem[];
};

const NavLink: FC<{
  href: string;
  active: boolean;
  onNavigate: () => void;
  children: string;
}> = ({ href, active, onNavigate, children }) => (
  <Link
    href={href}
    onClick={onNavigate}
    aria-current={active ? "page" : undefined}
    ref={(el) => {
      if (active) el?.scrollIntoView({ block: "nearest" });
    }}
    className={cn(
      "block rounded-[10px] px-3 py-1.5 text-sm transition-colors",
      active ? "bg-accent/10 font-medium text-accent" : "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"
    )}
  >
    {children}
  </Link>
);

export const AppSidebar: FC<AppSidebarProps> = ({ items }) => {
  const t = useTranslations("docs");
  const { open: mobileOpen, setOpen: setMobileOpen } = useSidebar();
  const pathname = usePathname();

  const close = () => setMobileOpen(false);

  const sidebarContent = (
    <nav aria-label={t("documentation")} className="space-y-8">
      {items.map((item) => (
        <div key={item.slug}>
          <p className="mb-2 px-3 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted-foreground/80">{item.title}</p>

          {item.slug === "changelog" ? (
            <NavLink href={docHref(item.path)} active={pathname.startsWith("/changelog")} onNavigate={close}>
              {item.title}
            </NavLink>
          ) : (
            <ul className="space-y-0.5">
              {item.children.map((child) => {
                const href = docHref(child.path);

                return (
                  <li key={child.slug}>
                    <NavLink href={href} active={pathname === href} onNavigate={close}>
                      {child.title}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <aside className="hidden self-stretch lg:block">
        <div className="docs-sidebar-scroll sticky top-32 max-h-[calc(100dvh-9rem)] space-y-6 overflow-y-auto pb-10 [mask-image:linear-gradient(to_bottom,black_calc(100%-2.5rem),transparent)]">
          <SearchTrigger />
          {sidebarContent}
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="docs-sidebar-scroll gap-6 overflow-y-auto p-5 lg:hidden">
          <SheetTitle>{t("documentation")}</SheetTitle>
          <SheetDescription className="sr-only">{t("documentation")}</SheetDescription>
          <SearchTrigger />
          {sidebarContent}
        </SheetContent>
      </Sheet>
    </>
  );
};