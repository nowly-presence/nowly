import { MobileSidebarToggle } from "@/features/docs-content/components/mobile-sidebar-toggle";
import { SearchProvider } from "@/features/docs-content/components/search-provider";
import { AppSidebar } from "@/features/docs-content/components/sidebar";
import { SidebarProvider } from "@/components/sidebar-context";
import { getNavigationItems } from "@/features/docs-content/lib/content";
import { getLocale } from "next-intl/server";
import type { PropsWithChildren, ReactElement } from "react";

const Layout = async ({ children }: PropsWithChildren): Promise<ReactElement> => {
  const locale = await getLocale();

  const navItems = getNavigationItems(locale);

  return (
    <SidebarProvider>
      <SearchProvider>
        <div className="mx-auto w-full max-w-7xl flex-1 px-5 pb-24 pt-10 sm:px-10 sm:pt-14">
          <div className="grid items-start gap-x-12 gap-y-6 lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)_13rem]">
            <AppSidebar items={navItems} />
            <div className="contents">
              <MobileSidebarToggle />
              {children}
            </div>
          </div>
        </div>
      </SearchProvider>
    </SidebarProvider>
  );
};

export default Layout;