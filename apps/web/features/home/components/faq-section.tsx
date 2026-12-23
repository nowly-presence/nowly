import { ButtonLink } from "@/components/button-link";
import { FaqAccordion } from "@/features/faq/components/accordion";
import { SplitIntro, SplitSection } from "@/features/home/components/split-section";
import { JsonLd } from "@/features/seo/components/json-ld";
import { Link } from "@/i18n/navigation";
import { DISCORD_INVITE_URL } from "@/lib/constants";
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
      <SplitSection
        id="faq"
        tone="alt"
        media={
          <FaqAccordion
            defaultOpenId="faq-0"
            items={items.map((item, index) => ({
              id: `faq-${index}`,
              question: item.question,
              answer: item.answer
            }))}
          />
        }
      >
        <SplitIntro eyebrow={t("eyebrow")} title={t("title")} description={t("description")}>
          <ButtonLink href="/faq" variant="inverted">
            {t("faq")}
            <RiArrowRightLine data-icon="inline-end" />
          </ButtonLink>
          <p className="mt-5 text-sm text-muted-foreground">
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
        </SplitIntro>
      </SplitSection>
    </>
  );
};