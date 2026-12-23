import { FaqGroupedAccordion } from "@/features/faq/components/accordion";
import { JsonLd } from "@/features/seo/components/json-ld";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";

type FaqItem = {
  category: string;
  question: string;
  answer: string;
};

export const FaqPageView = async () => {
  const [t, library, desktop, support] = await Promise.all([
    getTranslations("faqPage"),
    getTranslations("pages.library"),
    getTranslations("pages.desktop"),
    getTranslations("pages.contact")
  ]);

  const items = t.raw("items") as FaqItem[];
  const categories = [...new Set(items.map((item) => item.category))];
  const groups = categories
    .map((category) => ({
      id: category,
      title: t(`categories.${category}`),
      items: items
        .filter((item) => item.category === category)
        .map((item, index) => ({
          id: `${category}-${index}`,
          question: item.question,
          answer: item.answer
        }))
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer
            }
          }))
        }}
      />

      <div className="pb-24 pt-16 sm:pb-32 sm:pt-24">
        <header className="mx-auto w-full max-w-7xl px-5 sm:px-10">
          <p className="mb-3 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent">{t("eyebrow")}</p>
          <h1 className="text-pretty text-[2.2rem] font-medium leading-[1.08] tracking-tight text-foreground sm:text-[3.5rem]">{t("title")}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">{t("description")}</p>
          <nav aria-label={t("eyebrow")} className="mt-8 flex flex-wrap gap-3 text-sm">
            <Link href="/library" className="underline underline-offset-4 hover:text-foreground">
              {library("title")}
            </Link>
            <Link href="/desktop" className="underline underline-offset-4 hover:text-foreground">
              {desktop("title")}
            </Link>
            <Link href="/contact" className="underline underline-offset-4 hover:text-foreground">
              {support("title")}
            </Link>
          </nav>
        </header>

        <main className="mx-auto mt-16 w-full max-w-7xl px-5 sm:mt-24 sm:px-10">
          <FaqGroupedAccordion groups={groups} />
        </main>
      </div>
    </>
  );
};