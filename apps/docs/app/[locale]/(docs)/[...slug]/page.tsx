import { EditOnGitHub } from "@/features/docs-content/components/edit-on-github";
import { OpenIn } from "@/features/docs-content/components/open-in";
import { PageNavigation } from "@/features/docs-content/components/page-navigation";
import { TableOfContents } from "@/features/docs-content/components/table-of-contents";
import { getAdjacentPages, getCategoryForPath, getDocContent, getDocLocales } from "@/features/docs-content/lib/content";
import { DocJsonLd } from "@/features/seo/components/doc-json-ld";
import { docHref } from "@/features/docs-content/lib/href";
import { compileDoc } from "@/features/docs-content/lib/compile-doc";
import { createMetadata, docsOgImage } from "@/features/seo/lib/seo";
import type { LocaleString } from "@nowly/locales";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ScrollToTop } from "@/features/docs-content/components/scroll-to-top";
import type { ReactElement } from "react";

type Props = {
  params: Promise<{
    slug: string[];
  }>;
};

const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const locale = await getLocale();

  const t = await getTranslations("docsMetadata");

  const { slug } = await params;

  const pageSlug = slug.join("/");
  const doc = getDocContent(pageSlug, locale);

  if (!doc) {
    return {
      title: t("not-found"),
      robots: {
        index: false,
        follow: false
      }
    };
  }

  const description = doc.description || t("documentation-description");

  return createMetadata({
    title: doc.title,
    description,
    locale: locale as LocaleString,
    path: docHref(doc.path),
    alternateLocales: getDocLocales(doc.path),
    canonicalLocale: getDocLocales(doc.path).includes(locale) ? locale : "en-US",
    type: "article",
    image: docsOgImage(doc.path, {
      title: doc.title,
      description,
      category: getCategoryForPath(pageSlug, locale)
    })
  });
};

const Page = async ({ params }: Props): Promise<ReactElement> => {
  const locale = await getLocale();

  const { slug } = await params;

  const pageSlug = slug.join("/");
  const doc = getDocContent(pageSlug, locale);

  if (!doc) {
    notFound();
  }

  const { content, tocItems } = await compileDoc(doc.content);

  const { prev, next } = getAdjacentPages(doc.path, locale);

  const category = getCategoryForPath(doc.path, locale);
  const minutes = Math.max(1, Math.ceil(doc.content.split(/\s+/).length / 220));
  const tDocs = await getTranslations("docs");

  return (
    <>
      <ScrollToTop />
      <DocJsonLd
        title={doc.title}
        description={doc.description}
        path={docHref(doc.path)}
        locale={getDocLocales(doc.path).includes(locale) ? locale : "en-US"}
        category={category}
      />
      <article className="min-w-0 max-w-3xl">
        <header className="mb-10">
          <div className="flex items-start justify-between gap-4">
            <p className="text-[0.7rem] font-medium uppercase tracking-[0.2em] text-accent">{category}</p>
            <OpenIn slug={doc.sourcePath} locale={locale} />
          </div>
          <h1 className="mt-2 text-pretty text-[2.1rem] font-medium leading-[1.1] tracking-tight text-foreground sm:text-[2.6rem]">{doc.title}</h1>
          {doc.description && <p className="mt-4 text-[1.1rem] leading-relaxed text-foreground/68">{doc.description}</p>}
          <p className="mt-4 text-sm text-muted-foreground">{tDocs("minutes", { count: minutes })}</p>
        </header>

        {content}

        <div className="mt-14 flex items-center">
          <EditOnGitHub slug={doc.sourcePath} locale={locale} />
        </div>

        <PageNavigation prev={prev} next={next} />
      </article>

      <TableOfContents items={tocItems} />
    </>
  );
};

export { generateMetadata };

export default Page;