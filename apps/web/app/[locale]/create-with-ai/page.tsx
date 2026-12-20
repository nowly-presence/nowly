import { CreateWithAiView } from "@/features/create-with-ai/components/view";
import { WebPageJsonLd } from "@/features/seo/components/web-page-json-ld";
import { createMetadata } from "@/features/seo/lib/seo";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

export const generateMetadata = async (): Promise<Metadata> => {
  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations("pages.create-with-ai")
  ]);
  return createMetadata({
    title: t("title"),
    description: t("description"),
    locale,
    path: "/create-with-ai"
  });
};

const Page = async () => {
  const t = await getTranslations("pages.create-with-ai");
  return (
    <>
      <WebPageJsonLd name={t("title")} description={t("description")} path="/create-with-ai" />
      <CreateWithAiView />
    </>
  );
};

export default Page;