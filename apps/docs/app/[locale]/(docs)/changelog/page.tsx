import { EditOnGitHub } from "@/features/docs-content/components/edit-on-github";
import { ScrollToTop } from "@/features/docs-content/components/scroll-to-top";
import { TableOfContents } from "@/features/docs-content/components/table-of-contents";
import { Link } from "@/i18n/navigation";
import { getDocContent, getDocLocales } from "@/features/docs-content/lib/content";
import { compileDoc } from "@/features/docs-content/lib/compile-doc";
import { createMetadata, docsOgImage } from "@/features/seo/lib/seo";
import { getChangelogList } from "@nowly/changelog";
import type { LocaleString } from "@nowly/locales";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactElement } from "react";

const CHANGELOG_SLUG = "changelog";

// Unreleased versions carry a placeholder such as "To be determined" instead of a date.
const formatReleaseDate = (date: string | null, locale: string): string | null => {
  const match = date ? /^(\d{4})-(\d{2})-(\d{2})/.exec(date) : null;

  if (!match) return null;

  return new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
};

const generateMetadata = async (): Promise<Metadata> => {
  const locale = await getLocale();

  const t = await getTranslations("docsMetadata");

  const doc = getDocContent(CHANGELOG_SLUG, locale);

  if (!doc) {
    return {
      title: t("not-found"),
      robots: {
        index: false,
        follow: false
      }
    };
  }

  const description = doc.description || t("changelog-description");

  return createMetadata({
    title: doc.title,
    description,
    locale: locale as LocaleString,
    path: "/changelog",
    alternateLocales: getDocLocales(CHANGELOG_SLUG),
    canonicalLocale: getDocLocales(CHANGELOG_SLUG).includes(locale) ? locale : "en-US",
    image: docsOgImage("changelog", {
      title: doc.title,
      description,
      category: t("changelog")
    })
  });
};

const Page = async (): Promise<ReactElement> => {
  const locale = await getLocale();

  const doc = getDocContent(CHANGELOG_SLUG, locale);

  if (!doc) {
    notFound();
  }

  const releases = getChangelogList(locale);
  const { content, tocItems } = await compileDoc(doc.content);

  const tDocs = await getTranslations("docs");

  return (
    <>
      <ScrollToTop />
      <article className="min-w-0 max-w-3xl">
        <header className="mb-10">
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent">{tDocs("documentation")}</p>
          <h1 className="mt-2 text-pretty text-[2.1rem] font-medium leading-[1.1] tracking-tight text-foreground sm:text-[2.6rem]">{doc.title}</h1>
          {doc.description && <p className="mt-4 text-[1.1rem] leading-relaxed text-foreground/68">{doc.description}</p>}
        </header>

        {content}

        <ol className="mt-10 border-l border-border">
          {releases.map((release) => (
            <li key={release.slug} className="relative pb-10 pl-8 last:pb-0">
              <span className="absolute -left-[5px] top-2 size-2.5 rounded-full bg-accent ring-4 ring-background" aria-hidden="true" />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="text-xl font-medium tracking-tight">
                  <Link href={`/changelog/${release.slug}`} className="hover:text-accent">
                    {release.version}
                  </Link>
                </h2>
                {formatReleaseDate(release.date, locale) && (
                  <time dateTime={release.date ?? undefined} className="text-sm text-muted-foreground">
                    {formatReleaseDate(release.date, locale)}
                  </time>
                )}
              </div>
              {release.description && <p className="mt-2 leading-[1.75] text-foreground/80">{release.description}</p>}
            </li>
          ))}
        </ol>

        <div className="mt-14 flex items-center">
          <EditOnGitHub slug={CHANGELOG_SLUG} locale="en-US" />
        </div>
      </article>

      <TableOfContents items={tocItems} />
    </>
  );
};

export { generateMetadata };

export default Page;