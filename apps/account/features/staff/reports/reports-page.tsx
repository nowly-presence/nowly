"use client";

import { Frame } from "@/features/shell/components/frame";
import { PageHeader } from "@/features/shell/components/page-header";
import { fetchReports, type ReportFilter } from "@/features/staff/reports/api";
import { readableName } from "@/features/staff/reports/readable-name";
import { ReportStatusBadge } from "@/features/staff/reports/report-status-badge";
import { useReportPoll } from "@/features/staff/reports/use-report-poll";
import { Link } from "@/i18n/navigation";
import { Button } from "@nowly/ui";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useState } from "react";

const FILTERS: readonly ReportFilter[] = ["todo", "waiting", "mine", "all"];
const PREVIEW_MAX = 120;

export const ReportsPage = () => {
  const t = useTranslations("staff");
  const format = useFormatter();
  const [filter, setFilter] = useState<ReportFilter>("todo");
  const load = useCallback(() => fetchReports(filter), [filter]);
  const { data: reports, failed } = useReportPoll(load);

  return (
    <>
      <PageHeader title={t("reports-title")} description={t("reports-description")}>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("reports-title")}>
          {FILTERS.map((entry) => (
            <Button key={entry} size="sm" variant={filter === entry ? "secondary" : "outline"} onClick={() => setFilter(entry)}>
              {t(`reports-filter-${entry}`)}
            </Button>
          ))}
        </div>
      </PageHeader>
      <div className="flex max-w-3xl flex-col gap-4">
        {failed ? <p className="text-sm text-destructive">{t("error")}</p> : null}
        {!reports && !failed ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
        {reports ? (
          <Frame title={t("reports-list-title", { count: reports.length })} description={t("reports-list-description")} padded={false}>
            {reports.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t("reports-empty")}</p> : null}
            {reports.map((report) => (
              <Link
                key={report.id}
                href={`/moderation/reports/${encodeURIComponent(report.id)}`}
                className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-muted/50"
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                    {report.unread ? <span role="img" aria-hidden className="size-2 rounded-full bg-primary" /> : null}
                    <span className="break-words">{readableName(report.slug)}</span>
                    <ReportStatusBadge status={report.status} />
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{report.lastMessage?.body.replace(/\s+/g, " ").slice(0, PREVIEW_MAX) ?? ""}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[
                      report.reporterLabel,
                      format.dateTime(new Date(report.lastMessageAt), {
                        dateStyle: "medium",
                        timeStyle: "short"
                      })
                    ].join(", ")}
                  </p>
                </div>
              </Link>
            ))}
          </Frame>
        ) : null}
      </div>
    </>
  );
};