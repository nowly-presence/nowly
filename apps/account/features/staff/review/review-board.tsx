"use client";

import { SubmissionStatusBadge } from "@/features/account/components/submission-status-badge";
import { fetchReviewQueue, type QueueItem, type SubmissionStatus } from "@/features/account/lib/submission-api";
import { PageHeader } from "@/features/shell/components/page-header";
import { useStaffNotifications } from "@/features/staff/notifications/provider";
import { fetchPublishedCodePresences, type PublishedCodePresence } from "@/features/staff/api";
import { PresenceBanner } from "@/features/staff/presences/presence-banner";
import { fetchOpenPulls, type OpenPull } from "@/features/staff/pulls/api";
import { PeekPanel } from "@/features/staff/review/peek-panel";
import { PresencePeekPanel } from "@/features/staff/review/presence-peek-panel";
import { PullPeekPanel } from "@/features/staff/review/pull-peek-panel";
import { Badge } from "@nowly/ui";
import { RiGithubLine } from "@nowly/ui/icons";
import { cn } from "@nowly/ui/utils";
import { useFormatter, useTranslations } from "next-intl";
import { Fragment, useCallback, useEffect, useState, type KeyboardEvent, type ReactNode } from "react";

const BOARD_STATUSES: readonly SubmissionStatus[] = ["submitted", "changes_requested", "approved", "in_progress", "published", "rejected"];
const TABLE_COLUMNS = 5;

type Selection =
  | {
      kind: "submission";
      id: string;
    }
  | {
      kind: "presence";
      slug: string;
    }
  | {
      kind: "pull";
      number: number;
    }
  | null;

type BoardRow = {
  key: string;
  updatedAt: string;
  node: ReactNode;
};

export const ReviewBoard = () => {
  const t = useTranslations("staff");
  const account = useTranslations("accountPage");
  const format = useFormatter();
  const { lastEventAt } = useStaffNotifications();
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [codePresences, setCodePresences] = useState<PublishedCodePresence[] | null>(null);
  const [pulls, setPulls] = useState<OpenPull[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [codeFailed, setCodeFailed] = useState(false);
  const [pullsFailed, setPullsFailed] = useState(false);
  const [selection, setSelection] = useState<Selection>(null);

  const load = useCallback((): void => {
    setFailed(false);
    setCodeFailed(false);
    setPullsFailed(false);
    fetchReviewQueue("all")
      .then((queue) => setItems(queue.items))
      .catch(() => setFailed(true));
    fetchPublishedCodePresences()
      .then(setCodePresences)
      .catch(() => {
        setCodePresences([]);
        setCodeFailed(true);
      });
    fetchOpenPulls()
      .then(setPulls)
      .catch(() => {
        setPulls([]);
        setPullsFailed(true);
      });
  }, []);

  useEffect(load, [load, lastEventAt]);

  const selectedSubmission = selection?.kind === "submission" ? (items?.find((item) => item.id === selection.id) ?? null) : null;
  const selectedPresence = selection?.kind === "presence" ? (codePresences?.find((item) => item.slug === selection.slug) ?? null) : null;
  const selectedPull = selection?.kind === "pull" ? (pulls?.find((pull) => pull.number === selection.number) ?? null) : null;

  const selectable = (active: boolean) =>
    cn("cursor-pointer align-middle outline-none transition-colors hover:bg-foreground/4 focus-visible:bg-foreground/4", active && "bg-primary/8");

  const rowProps = (onSelect: () => void, active: boolean) => ({
    tabIndex: 0,
    "aria-selected": active,
    onClick: onSelect,
    onKeyDown: (event: KeyboardEvent<HTMLTableRowElement>) => {
      if (event.key !== "Enter" && event.key !== " ") return;

      event.preventDefault();
      onSelect();
    },
    className: selectable(active)
  });

  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium" });

  const renderSubmissionRow = (item: QueueItem): BoardRow => ({
    key: `submission-${item.id}`,
    updatedAt: item.updatedAt,
    node: (
      <tr
        {...rowProps(
          () =>
            setSelection({
              kind: "submission",
              id: item.id
            }),
          selection?.kind === "submission" && selection.id === item.id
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
        <td className="py-2.5 pr-4 text-right whitespace-nowrap text-muted-foreground">{date(item.updatedAt)}</td>
      </tr>
    )
  });

  const renderCodePresenceRow = (item: PublishedCodePresence): BoardRow => {
    const announcementLabel = item.announcement
      ? item.announcement.status === "sent"
        ? t("announcement-row-sent")
        : t("announcement-row-scheduled")
      : t("announcement-row-none");

    return {
      key: `presence-${item.slug}`,
      updatedAt: item.updatedAt,
      node: (
        <tr
          {...rowProps(
            () =>
              setSelection({
                kind: "presence",
                slug: item.slug
              }),
            selection?.kind === "presence" && selection.slug === item.slug
          )}
        >
          <td className="py-2.5 pr-4 pl-4">
            <span className="flex min-w-0 items-center gap-3">
              <PresenceBanner compact slug={item.slug} />
              <span className="min-w-0">
                <span className="block truncate font-medium text-foreground">{item.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{item.slug}</span>
              </span>
            </span>
          </td>
          <td className="py-2.5 pr-4">
            <span className="flex flex-col items-start gap-1">
              <Badge variant="outline">{t("row-kind-code")}</Badge>
              <Badge variant={item.announcement ? (item.announcement.status === "sent" ? "secondary" : "default") : "outline"}>{announcementLabel}</Badge>
            </span>
          </td>
          <td className="py-2.5 pr-4 text-muted-foreground">{item.author ?? "-"}</td>
          <td className="py-2.5 pr-4 text-muted-foreground">{item.version ? `v${item.version}` : "-"}</td>
          <td className="py-2.5 pr-4 text-right whitespace-nowrap text-muted-foreground">{date(item.updatedAt)}</td>
        </tr>
      )
    };
  };

  const renderPullRow = (pull: OpenPull): BoardRow => ({
    key: `pull-${pull.number}`,
    updatedAt: pull.updatedAt,
    node: (
      <tr
        {...rowProps(
          () =>
            setSelection({
              kind: "pull",
              number: pull.number
            }),
          selection?.kind === "pull" && selection.number === pull.number
        )}
      >
        <td className="py-2.5 pr-4 pl-4">
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-[10px] bg-foreground/8 ring-1 ring-foreground/10">
              <RiGithubLine className="size-6 text-muted-foreground" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium text-foreground">{pull.title}</span>
              <span className="block truncate text-xs text-muted-foreground">#{pull.number}</span>
            </span>
          </span>
        </td>
        <td className="py-2.5 pr-4 text-muted-foreground">{t("row-kind-pull")}</td>
        <td className="py-2.5 pr-4 text-muted-foreground">{pull.author?.login ?? "-"}</td>
        <td className="py-2.5 pr-4 text-muted-foreground">#{pull.number}</td>
        <td className="py-2.5 pr-4 text-right whitespace-nowrap text-muted-foreground">{date(pull.updatedAt)}</td>
      </tr>
    )
  });

  const loading = items === null || codePresences === null || pulls === null;

  const sections =
    items && codePresences && pulls
      ? [
          {
            key: "pulls",
            header: (
              <span className="flex items-center gap-2">
                <Badge variant="default">{t("pulls-title")}</Badge>
                <span className="text-xs font-normal text-muted-foreground">{pulls.length}</span>
              </span>
            ),
            rows: pulls.map(renderPullRow),
            empty: pullsFailed ? t("error") : t("pulls-empty")
          },
          ...BOARD_STATUSES.map((status) => {
            const submissionRows = items.filter((item) => item.status === status).map(renderSubmissionRow);

            const rows =
              status === "published"
                ? [...submissionRows, ...codePresences.map(renderCodePresenceRow)].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
                : submissionRows;

            return {
              key: status,
              header: (
                <span className="flex items-center justify-between gap-2">
                  <SubmissionStatusBadge status={status} />
                  <span className="text-xs font-normal text-muted-foreground">{rows.length}</span>
                </span>
              ),
              rows,
              empty: status === "published" && codeFailed ? t("error") : t("board-column-empty")
            };
          })
        ]
      : [];

  return (
    <>
      <PageHeader title={t("board-title")} description={t("board-description")} />
      {failed ? <p className="text-sm text-destructive">{t("error")}</p> : null}
      {loading && !failed ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
      {!loading && items ? (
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
                {sections.map((section) => (
                  <tbody key={section.key} className="divide-y divide-border">
                    <tr className="border-t border-border bg-muted/40">
                      <th colSpan={TABLE_COLUMNS} className="px-4 py-2 text-left">
                        {section.header}
                      </th>
                    </tr>
                    {section.rows.length === 0 ? (
                      <tr>
                        <td colSpan={TABLE_COLUMNS} className="px-4 py-3 text-xs text-muted-foreground">
                          {section.empty}
                        </td>
                      </tr>
                    ) : (
                      section.rows.map((row) => <Fragment key={row.key}>{row.node}</Fragment>)
                    )}
                  </tbody>
                ))}
              </table>
            </div>
          </div>
          {selectedPull ? (
            <PullPeekPanel pull={selectedPull} />
          ) : selectedPresence ? (
            <PresencePeekPanel item={selectedPresence} onChanged={load} />
          ) : (
            <PeekPanel item={selectedSubmission} onChanged={load} />
          )}
        </div>
      ) : null}
    </>
  );
};