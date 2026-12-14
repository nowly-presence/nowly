import { Footer } from "@/features/layout/components/footer";
import { Navbar } from "@/features/layout/components/navbar";
import { AnnouncementBar } from "@/features/layout/components/announcement-bar";
import { toClientMessages } from "@/i18n/client-messages";
import { routing } from "@/i18n/routing";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { generateMetadata, viewport } from "./metadata";

export { generateMetadata, viewport };

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

type LayoutProps = PropsWithChildren<{
  params: Promise<{
    locale: string;
  }>;
}>;

const Layout = async ({ children, params }: LayoutProps) => {
  const [{ locale }, messages, t] = await Promise.all([
    params,
    getMessages(),
    getTranslations("navbar")
  ]);

  return (
    <NextIntlClientProvider locale={locale} messages={toClientMessages(messages)}>
      <div className="relative flex min-h-dvh flex-col">
        <a href="#main-content" className="skip-link">
          {t("skip-content")}
        </a>
        <AnnouncementBar />
        <Navbar />
        <main id="main-content" tabIndex={-1} className="flex-1">
          {children}
        </main>
        <Footer />
      </div>
    </NextIntlClientProvider>
  );
};

export default Layout;