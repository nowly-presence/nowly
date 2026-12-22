"use client";

import { Frame } from "@/features/shell/components/frame";
import type { SubmissionRevisionSummary } from "@/features/account/lib/submission-api";
import { Badge } from "@nowly/ui";
import { useTranslations } from "next-intl";

const VARIANTS = {
  passed: "default",
  failed: "destructive",
  manual: "secondary",
  untested: "outline"
} as const;

export const AuthorTest = ({ test }: {
  test: SubmissionRevisionSummary["test"];
}) => {
  const t = useTranslations("staff");

  if (!test) return (
    <Frame title={t("author-test-title")} description={t("author-test-none")}>
      {null}
    </Frame>
  );

  const count = (status: keyof typeof VARIANTS) => test.pages.filter((page) => page.status === status).length;

  return (
    <Frame
      title={t("author-test-title")}
      description={t("author-test-summary", {
        runs: test.runs,
        passed: count("passed"),
        failed: count("failed"),
        manual: count("manual"),
        untested: count("untested")
      })}
    >
      <ul className="flex min-w-0 flex-col gap-1.5">
        {test.pages.map((page, index) => (
          <li key={`${page.name}-${index}`} className="flex min-w-0 items-center justify-between gap-3 text-sm">
            <span className="min-w-0 break-words text-foreground [overflow-wrap:anywhere]">{page.name}</span>
            <Badge variant={VARIANTS[page.status]}>{t(`author-test-${page.status}`)}</Badge>
          </li>
        ))}
      </ul>
    </Frame>
  );
};