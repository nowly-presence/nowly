import { ButtonLink } from "@/components/button-link";
import { FaqAccordion } from "@/features/faq/components/accordion";
import { homeSectionAltClass } from "@/features/home/components/section-heading";
import { JsonLd } from "@/features/seo/components/json-ld";
import { Link } from "@/i18n/navigation";
import { DISCORD_INVITE_URL } from "@/lib/constants";
import { cn } from "@nowly/ui/utils";
import { RiArrowRightLine } from "@remixicon/react";
import { getTranslations } from "next-intl/server";

const INLINE_LINK = "underline underline-offset-4 transition-colors hover:text-foreground";

export const FaqSection = async () => {
  const t = await getTranslations("faq");

  const items = t.raw("items") as Array<{
    question: string;
    answer: string;
  }>;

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
      <section id="faq" className={cn("home-section-deferred px-5 py-28 sm:px-10 sm:py-36", homeSectionAltClass)}>
        <div className="mx-auto grid w-full max-w-300 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] lg:gap-16">
          <div className="max-w-[28rem]">
            <p className="mb-3 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent">{t("eyebrow")}</p>
            <h2 className="text-pretty text-[26px] font-normal leading-tight text-foreground sm:text-[2.15rem]">{t("title")}</h2>
            <p className="mt-2 text-base leading-relaxed text-muted-foreground sm:text-lg">{t("description")}</p>
            <div className="mt-8">
              <ButtonLink href="/faq" variant="inverted">
                {t("faq")}
                <RiArrowRightLine data-icon="inline-end" />
              </ButtonLink>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              {t.rich("more", {
                guides: (chunks) => (
                  <Link href="/guides" className={INLINE_LINK}>
                    {chunks}
                  </Link>
                ),
                discord: (chunks) => (
                  <a href={DISCORD_INVITE_URL} rel="noreferrer" target="_blank" className={INLINE_LINK}>
                    {chunks}
                  </a>
                )
              })}
            </p>
          </div>

          <FaqAccordion
            defaultOpenId="faq-0"
            items={items.map((item, index) => ({
              id: `faq-${index}`,
              question: item.question,
              answer: item.answer
            }))}
          />
        </div>
      </section>
    </>
  );
};