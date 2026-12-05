"use client";

import { RiArrowLeftLine, RiArrowRightLine } from "@nowly/ui/icons";
import type { DocNavigationItem } from "@/features/docs-content/lib/types";
import { docHref } from "@/features/docs-content/lib/href";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@nowly/ui";
import { useTranslations } from "next-intl";
import type { FC } from "react";

type PageNavigationProps = {
  prev: DocNavigationItem | null;
  next: DocNavigationItem | null;
};

export const PageNavigation: FC<PageNavigationProps> = ({ prev, next }) => {
  const t = useTranslations("docs");

  return (
    <nav className="mt-12 grid gap-4 sm:grid-cols-2">
      {prev ? (
        <Link href={docHref(prev.slug)} className="group block rounded-[16px] outline-offset-4">
          <Card size="sm" className="h-full transition-colors group-hover:bg-foreground/6">
            <CardContent>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <RiArrowLeftLine className="size-3.5 text-accent transition-transform group-hover:-translate-x-0.5" />
                {t("previous")}
              </span>
              <span className="mt-1 block font-medium text-foreground">{prev.title}</span>
            </CardContent>
          </Card>
        </Link>
      ) : (
        <span className="hidden sm:block" />
      )}

      {next && (
        <Link href={docHref(next.slug)} className="group block rounded-[16px] text-right outline-offset-4">
          <Card size="sm" className="h-full transition-colors group-hover:bg-foreground/6">
            <CardContent>
              <span className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
                {t("next")}
                <RiArrowRightLine className="size-3.5 text-accent transition-transform group-hover:translate-x-0.5" />
              </span>
              <span className="mt-1 block font-medium text-foreground">{next.title}</span>
            </CardContent>
          </Card>
        </Link>
      )}
    </nav>
  );
};