import { SearchProvider } from "@/features/docs-content/components/search-provider";
import { SearchTrigger } from "@/features/docs-content/components/search-trigger";
import { getNavigationItems } from "@/features/docs-content/lib/content";
import { docHref } from "@/features/docs-content/lib/href";
import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardDescription, CardTitle } from "@nowly/ui";
import { RiArrowRightLine } from "@nowly/ui/icons";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactElement } from "react";

type CardLink = {
  path: string;
  title: string;
  description: string;
};

const DocCard = ({ path, title, description }: CardLink): ReactElement => (
  <Link href={docHref(path)} className="group block h-full rounded-[16px] outline-offset-4">
    <Card className="h-full transition-colors group-hover:bg-foreground/6">
      <CardContent className="flex h-full flex-col">
        <CardTitle className="text-lg leading-snug">{title}</CardTitle>
        <CardDescription className="mt-2 line-clamp-3 flex-1">{description}</CardDescription>
        <RiArrowRightLine className="mt-5 size-4 text-accent transition-transform group-hover:translate-x-0.5" />
      </CardContent>
    </Card>
  </Link>
);

const Page = async (): Promise<ReactElement> => {
  const locale = await getLocale();

  const t = await getTranslations("docsHome");

  const sections = getNavigationItems(locale);

  return (
    <SearchProvider>
      <div className="mx-auto w-full max-w-7xl px-5 pb-24 pt-10 sm:px-10 sm:pb-32 sm:pt-20">
        <header className="max-w-2xl">
          <p className="mb-3 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent">{t("eyebrow")}</p>
          <h1 className="text-pretty text-[2.2rem] font-medium leading-[1.08] tracking-tight text-foreground sm:text-[2.75rem]">{t("title")}</h1>
          <p className="mt-4 text-[1.05rem] leading-relaxed text-foreground/68">{t("description")}</p>
          <SearchTrigger size="lg" className="mt-8 max-w-xl" />
        </header>

        <div className="mt-16 space-y-16">
          {sections.map((section) => {
            const cards: CardLink[] =
              section.slug === "changelog"
                ? [
                    {
                      path: section.path,
                      title: section.title,
                      description: section.description
                    }
                  ]
                : section.children.map((page) => ({
                    path: page.path,
                    title: page.title,
                    description: page.description
                  }));

            return (
              <section key={section.slug} aria-labelledby={`docs-${section.slug}`}>
                <h2 id={`docs-${section.slug}`} className="text-sm font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  {section.title}
                </h2>
                <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {cards.map((card) => (
                    <li key={card.path}>
                      <DocCard {...card} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </SearchProvider>
  );
};

export default Page;