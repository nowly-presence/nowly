"use client";

import { SubmissionStatusBadge } from "@/features/account/components/submission-status-badge";
import { fetchReviewQueue, type QueueItem, type SubmissionStatus } from "@/features/account/lib/submission-api";
import { PageHeader } from "@/features/shell/components/page-header";
import { useStaffNotifications } from "@/features/staff/notifications/provider";
import { PresenceBanner } from "@/features/staff/presences/presence-banner";
import { PullList } from "@/features/staff/pulls/list";
import { PeekPanel } from "@/features/staff/review/peek-panel";
import { cn } from "@nowly/ui/utils";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

const BOARD_STATUSES: readonly SubmissionStatus[] = ["submitted", "changes_requested", "approved", "in_progress", "published", "rejected"];
const TABLE_COLUMNS = 5;

export const ReviewBoard = () => {
  const t = useTranslations("staff");
  const account = useTranslations("accountPage");
  const format = useFormatter();
  const { lastEventAt } = useStaffNotifications();
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback((): void => {
    setFailed(false);
    fetchReviewQueue("all")
      .then((queue) => setItems(queue.items))
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load, lastEventAt]);

  const selected = items?.find((item) => item.id === selectedId) ?? null;

  return (
    <>
      <PageHeader title={t("board-title")} description={t("board-description")} />
      {failed ? <p className="text-sm text-destructive">{t("error")}</p> : null}
      {!items && !failed ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
      {items ? (
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
          <div className="min-w-0 flex-1 overflow-x-auto rounded-[16px] bg-foreground/4 p-1 ring-1 ring-foreground/10">
            <div className="overflow-hidden rounded-[12px] bg-background ring-1 ring-foreground/10">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-foreground/2 text-left text-xs text-muted-foreground">
                    <th className="py-2.5 pr-4 pl-4 font-medium">{t("col-presence")}</th>
                    <th className="py-2.5 pr-4 font-medium">{t("col-kind")}</th>
                    <th className="py-2.5 pr-4 font-medium">{t("col-author")}</th>
                    <th className="py-2.5 pr-4 font-medium">{t("col-revision")}</th>
                    <th className="py-2.5 pr-4 text-right font-medium">{t("col-updated")}</th>
                  </tr>
                </thead>
                {BOARD_STATUSES.map((status) => {
                  const rows = items.filter((item) => item.status === status);
                  return (
                    <tbody key={status} className="divide-y divide-border">
                      <tr className="border-t border-border bg-muted/40">
                        <th colSpan={TABLE_COLUMNS} className="px-4 py-2 text-left">
                          <span className="flex items-center justify-between gap-2">
                            <SubmissionStatusBadge status={status} />
                            <span className="text-xs font-normal text-muted-foreground">{rows.length}</span>
                          </span>
                        </th>
                      </tr>
                      {rows.length === 0 ? (
                        <tr>
                          <td colSpan={TABLE_COLUMNS} className="px-4 py-3 text-xs text-muted-foreground">
                            {t("board-column-empty")}
                          </td>
                        </tr>
                      ) : (
                        rows.map((item) => (
                          <tr
                            key={item.id}
                            tabIndex={0}
                            aria-selected={item.id === selectedId}
                            onClick={() => setSelectedId(item.id)}
                            onKeyDown={(event) => {
                              if (event.key !== "Enter" && event.key !== " ") return;

                              event.preventDefault();
                              setSelectedId(item.id);
                            }}
                            className={cn(
                              "cursor-pointer align-middle outline-none transition-colors hover:bg-foreground/4 focus-visible:bg-foreground/4",
                              item.id === selectedId && "bg-primary/8"
                            )}
                          >
                            <td className="py-2.5 pr-4 pl-4">
                              <span className="flex min-w-0 items-center gap-3">
                                <PresenceBanner compact slug={item.slug} thumbnail={item.assets.thumbnail} logo={item.assets.logo} />
                                <span className="min-w-0">
                                  <span className="block truncate font-medium text-foreground">{item.name}</span>
                                  <span className="block truncate text-xs text-muted-foreground">{item.slug}</span>
                                </span>
                              </span>
                            </td>
                            <td className="py-2.5 pr-4 text-muted-foreground">{item.kind === "update" ? account("kind-update") : account("kind-create")}</td>
                            <td className="py-2.5 pr-4 text-muted-foreground">{item.author?.name ?? "-"}</td>
                            <td className="py-2.5 pr-4 text-muted-foreground">{account("revision-label", { number: item.revision })}</td>
                            <td className="py-2.5 pr-4 text-right whitespace-nowrap text-muted-foreground">
                              {format.dateTime(new Date(item.updatedAt), { dateStyle: "medium" })}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  );
                })}
              </table>
            </div>
          </div>
          <PeekPanel item={selected} onChanged={load} />
        </div>
      ) : null}
      <div className="mt-6">
        <PullList />
      </div>
    </>
  );
};