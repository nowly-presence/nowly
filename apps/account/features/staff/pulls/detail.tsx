"use client";

import { useSessionUser } from "@/features/account/components/session-provider";
import { fetchPull, PullApiError, type PullDetail, type PullFile, type PullState } from "@/features/staff/pulls/api";
import { PullReviewForm } from "@/features/staff/pulls/form";
import { Frame } from "@/features/shell/components/frame";
import { Link } from "@/i18n/navigation";
import { Badge } from "@nowly/ui";
import { buttonVariants } from "@nowly/ui/button-variants";
import { RiArrowLeftLine, RiExternalLinkLine } from "@nowly/ui/icons";
import { cn } from "@nowly/ui/utils";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

const STATE_TONE: Record<PullState, "default" | "secondary" | "destructive" | "outline"> = {
  open: "default",
  draft: "secondary",
  closed: "destructive",
  merged: "outline"
};

const FILE_TONE: Record<PullFile["status"], "default" | "secondary" | "destructive" | "outline"> = {
  added: "default",
  modified: "outline",
  removed: "destructive",
  renamed: "secondary"
};

type Load = "checking" | "ready" | "not-found" | "error";

const AssetImage = ({ src, alt, className }: {
  src: string;
  alt: string;
  className: string;
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) return null;

  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />;
};

const Patch = ({ patch }: { patch: string }) => (
  <pre className="max-h-96 max-w-full overflow-auto border-t border-border bg-muted/20 p-3 text-xs leading-relaxed">
    {patch.split("\n").map((line, index) => (
      <span
        key={index}
        className={cn(
          "block whitespace-pre",
          line.startsWith("+")
            ? "text-emerald-600 dark:text-emerald-400"
            : line.startsWith("-")
              ? "text-destructive"
              : line.startsWith("@@")
                ? "text-sky-600 dark:text-sky-400"
                : "text-muted-foreground"
        )}
      >
        {line || " "}
      </span>
    ))}
  </pre>
);

export const PullView = ({ number }: {
  number: string;
}) => {
  const t = useTranslations("staff");
  const account = useTranslations("accountPage");
  const format = useFormatter();
  const user = useSessionUser();
  const [load, setLoad] = useState<Load>("checking");
  const [pull, setPull] = useState<PullDetail | null>(null);
  const pullNumber = /^[1-9]\d{0,9}$/.test(number) ? Number(number) : null;

  const reload = useCallback(async (): Promise<void> => {
    if (!pullNumber) {
      setLoad("not-found");
      return;
    }

    try {
      setPull(await fetchPull(pullNumber));
      setLoad("ready");
    } catch (failure) {
      setLoad(failure instanceof PullApiError && failure.status === 404 ? "not-found" : "error");
    }
  }, [pullNumber]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const fileLabel = (status: PullFile["status"]): string =>
    status === "renamed"
      ? t("pull-file-renamed")
      : t(`change-${status === "modified" ? "changed" : status}`);

  return (
    <>
      <Link href="/moderation/review" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <RiArrowLeftLine className="size-4" />
        {t("detail-back")}
      </Link>
      {load === "checking" ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
      {load === "error" ? <p className="text-sm text-destructive">{t("error")}</p> : null}
      {load === "not-found" ? <p className="text-sm text-muted-foreground">{t("pull-not-found")}</p> : null}
      {load === "ready" && pull ? (
        <div className="flex min-w-0 flex-col gap-5">
          <section className="flex min-w-0 flex-col gap-1 rounded-[16px] bg-foreground/4 p-1 ring-1 ring-foreground/10">
            <div className="flex min-w-0 flex-col gap-4 rounded-[12px] bg-background p-4 ring-1 ring-foreground/10 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <h1 className="min-w-0 break-words text-xl font-semibold tracking-tight text-foreground [overflow-wrap:anywhere]">{pull.title}</h1>
                  <Badge variant={STATE_TONE[pull.state]}>{t(`pull-state-${pull.state}`)}</Badge>
                </div>
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                  <span>#{pull.number}</span>
                  {pull.author ? <span>{account("by-author", { name: pull.author.login })}</span> : null}
                  {pull.headRepo ? <span>{`${pull.headRepo}:${pull.headRef} → ${pull.baseRef}`}</span> : null}
                </p>
                <a
                  href={pull.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex w-fit max-w-full items-center gap-1 text-sm text-foreground underline underline-offset-4"
                >
                  {t("pull-github")}
                  <RiExternalLinkLine className="size-3.5 shrink-0" />
                </a>
              </div>
              {pull.presence ? (
                <div className="flex w-full shrink-0 items-center gap-3 lg:w-72">
                  <span className="relative block h-16 w-28 shrink-0 overflow-hidden rounded-[10px] bg-foreground/6 ring-1 ring-foreground/10">
                    <AssetImage src={pull.presence.assets.thumbnail} alt="" className="size-full object-cover" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium text-foreground">{pull.presence.name}</span>
                    {pull.presence.category ? <span className="truncate text-xs text-muted-foreground">{pull.presence.category}</span> : null}
                  </span>
                </div>
              ) : null}
            </div>
          </section>

          <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="flex min-w-0 flex-col gap-5">
              {pull.body.trim() ? (
                <Frame title={t("pull-body-title")} description={t("pull-body-description")}>
                  <p className="min-w-0 whitespace-pre-wrap break-words text-sm text-foreground/85 [overflow-wrap:anywhere]">{pull.body}</p>
                </Frame>
              ) : null}

              {pull.presence ? (
                <Frame title={t("pull-presence-title")} description={t("pull-presence-description")}>
                  <dl className="flex min-w-0 flex-col gap-2 text-sm">
                    <div className="grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] gap-3">
                      <dt className="text-muted-foreground">{t("f-name")}</dt>
                      <dd className="min-w-0 break-words text-foreground [overflow-wrap:anywhere]">{pull.presence.name}</dd>
                    </div>
                    {pull.presence.category ? (
                      <div className="grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] gap-3">
                        <dt className="text-muted-foreground">{t("f-category")}</dt>
                        <dd className="break-words text-foreground [overflow-wrap:anywhere]">{pull.presence.category}</dd>
                      </div>
                    ) : null}
                    {pull.presence.color ? (
                      <div className="grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] gap-3">
                        <dt className="text-muted-foreground">{t("f-color")}</dt>
                        <dd>
                          <span className="inline-flex items-center gap-2">
                            <span className="size-3 rounded-full border border-border" style={{ backgroundColor: pull.presence.color }} />
                            {pull.presence.color}
                          </span>
                        </dd>
                      </div>
                    ) : null}
                    {pull.presence.authorName || pull.presence.authorGithub ? (
                      <div className="grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] gap-3">
                        <dt className="text-muted-foreground">{t("f-author")}</dt>
                        <dd className="break-words text-foreground [overflow-wrap:anywhere]">
                          {[pull.presence.authorName, pull.presence.authorGithub ? `@${pull.presence.authorGithub}` : null].filter(Boolean).join(" ")}
                        </dd>
                      </div>
                    ) : null}
                    {pull.presence.domains.length ? (
                      <div className="grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] gap-3">
                        <dt className="text-muted-foreground">{t("pull-domains")}</dt>
                        <dd className="min-w-0 break-all text-foreground">{pull.presence.domains.join(", ")}</dd>
                      </div>
                    ) : null}
                  </dl>
                  {pull.presence.description ? <p className="text-sm text-muted-foreground">{pull.presence.description}</p> : null}
                  <div className="flex flex-wrap items-center gap-3">
                    <AssetImage
                      src={pull.presence.assets.logo}
                      alt=""
                      className="size-16 rounded-[10px] bg-foreground/6 object-cover ring-1 ring-foreground/10"
                    />
                    <AssetImage
                      src={pull.presence.assets.icon}
                      alt=""
                      className="size-16 rounded-[10px] bg-foreground/6 object-cover ring-1 ring-foreground/10"
                    />
                  </div>
                </Frame>
              ) : null}

              <Frame title={t("pull-changes-title")} description={t("pull-changes-description", { count: pull.changedFiles })} padded={false}>
                {pull.files.map((file) => (
                  <details key={file.path} className="min-w-0" open>
                    <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-4 py-2.5 text-xs">
                      <Badge variant={FILE_TONE[file.status]}>{fileLabel(file.status)}</Badge>
                      <span className="min-w-0 break-all font-medium text-foreground">{file.path}</span>
                      {file.previousPath ? <span className="text-muted-foreground">← {file.previousPath}</span> : null}
                      <span className="ml-auto shrink-0 text-muted-foreground">
                        <span className="text-emerald-600 dark:text-emerald-400">+{file.additions}</span>{" "}
                        <span className="text-destructive">−{file.deletions}</span>
                      </span>
                    </summary>
                    {file.patch ? <Patch patch={file.patch} /> : null}
                  </details>
                ))}
              </Frame>

              <Frame title={t("pull-commits-title")} description={t("pull-commits-description", { count: pull.commits.length })} padded={false}>
                {pull.commits.map((commit) => (
                  <div key={commit.sha} className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      {commit.avatarUrl ? (
                        <AssetImage src={commit.avatarUrl} alt="" className="size-7 shrink-0 rounded-full bg-foreground/6 object-cover" />
                      ) : null}
                      <div className="min-w-0">
                        <p className="min-w-0 break-words text-sm text-foreground [overflow-wrap:anywhere]">{commit.message.split("\n")[0]}</p>
                        <p className="text-xs text-muted-foreground">
                          {[
                            commit.authorLogin ?? commit.authorName,
                            commit.date
                              ? format.dateTime(new Date(commit.date), {
                                  dateStyle: "medium",
                                  timeStyle: "short"
                                })
                              : null
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                    </div>
                    <a
                      href={commit.url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 font-mono text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    >
                      {commit.shortSha}
                    </a>
                  </div>
                ))}
              </Frame>

              <Frame title={t("pull-conversation-title")} description={t("pull-conversation-description")}>
                {pull.thread.length === 0 ? <p className="text-sm text-muted-foreground">{t("pull-conversation-empty")}</p> : null}
                <ol className="flex flex-col gap-3">
                  {pull.thread.map((entry) => (
                    <li key={entry.id} className="min-w-0 rounded-[12px] bg-foreground/3 p-3 ring-1 ring-foreground/10">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <Badge variant={entry.kind === "review" ? "outline" : "secondary"}>
                            {entry.kind === "review" ? (entry.state?.toLowerCase() ?? t("pull-review-kind")) : t("pull-verdict-comment")}
                          </Badge>
                          <span className="text-xs font-medium text-foreground">{entry.author?.login ?? "-"}</span>
                        </div>
                        <time dateTime={entry.createdAt} className="shrink-0 text-xs text-muted-foreground">
                          {format.dateTime(new Date(entry.createdAt), {
                            dateStyle: "medium",
                            timeStyle: "short"
                          })}
                        </time>
                      </div>
                      <p className="mt-2 min-w-0 whitespace-pre-wrap break-words text-sm text-foreground/85 [overflow-wrap:anywhere]">{entry.body}</p>
                    </li>
                  ))}
                </ol>
              </Frame>
            </div>

            <aside className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-6 xl:self-start">
              {pull.state === "open" || pull.state === "draft" ? (
                user.capabilities.includes("review") ? (
                  <PullReviewForm pull={pull} onChanged={() => void reload()} />
                ) : null
              ) : (
                <Frame title={t("pull-review-title")} description={t("pull-review-description")}>
                  <p className="text-sm text-muted-foreground">{t("pull-not-open-note")}</p>
                </Frame>
              )}
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/moderation/review"
                  className={cn(
                    buttonVariants({
                      variant: "ghost",
                      size: "sm"
                    })
                  )}
                >
                  {t("detail-back")}
                </Link>
                <a
                  href={pull.url}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(
                    buttonVariants({
                      variant: "outline",
                      size: "sm"
                    })
                  )}
                >
                  {t("pull-github")}
                </a>
              </div>
            </aside>
          </div>
        </div>
      ) : null}
    </>
  );
};