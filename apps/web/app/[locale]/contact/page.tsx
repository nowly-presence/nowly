import { ContactView } from "@/features/contact/components/contact-view";
import { WebPageJsonLd } from "@/features/seo/components/web-page-json-ld";
import { createMetadata } from "@/features/seo/lib/seo";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

export const generateMetadata = async (): Promise<Metadata> => {
  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations("pages.contact")
  ]);
  return createMetadata({
    title: t("title"),
    description: t("description"),
    locale,
    path: "/contact"
  });
};

const Page = async () => {
  const t = await getTranslations("pages.contact");
  return (
    <>
      <WebPageJsonLd name={t("title")} description={t("description")} path="/contact" />
      <ContactView />
    </>
  );
};

export default Page;