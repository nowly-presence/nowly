"use client";

import { useStaffNotifications } from "@/features/staff/notifications/provider";
import { fetchOpenPulls, type OpenPull, type PullState } from "@/features/staff/pulls/api";
import { Frame } from "@/features/shell/components/frame";
import { Link } from "@/i18n/navigation";
import { Badge } from "@nowly/ui";
import { buttonVariants } from "@nowly/ui/button-variants";
import { cn } from "@nowly/ui/utils";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

const STATE_TONE: Record<PullState, "default" | "secondary" | "destructive" | "outline"> = {
  open: "default",
  draft: "secondary",
  closed: "destructive",
  merged: "outline"
};

export const PullList = () => {
  const t = useTranslations("staff");
  const account = useTranslations("accountPage");
  const format = useFormatter();
  const { lastEventAt } = useStaffNotifications();
  const [items, setItems] = useState<OpenPull[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback((): void => {
    setFailed(false);
    fetchOpenPulls()
      .then(setItems)
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load, lastEventAt]);

  return (
    <Frame
      title={t("pulls-title")}
      description={t("pulls-description")}
      padded={false}
      action={items ? <Badge variant="outline">{items.length}</Badge> : undefined}
    >
      {failed ? <p className="p-4 text-sm text-destructive">{t("error")}</p> : null}
      {!items && !failed ? <p className="p-4 text-sm text-muted-foreground">{t("loading")}</p> : null}
      {items && items.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t("pulls-empty")}</p> : null}
      {items?.map((pull) => (
        <div key={pull.number} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
              <span className="break-words [overflow-wrap:anywhere]">{pull.title}</span>
              <Badge variant={STATE_TONE[pull.state]}>{t(`pull-state-${pull.state}`)}</Badge>
            </p>
            <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <span>#{pull.number}</span>
              {pull.author ? <span>{account("by-author", { name: pull.author.login })}</span> : null}
              <span>{format.dateTime(new Date(pull.updatedAt), { dateStyle: "medium" })}</span>
            </p>
          </div>
          <Link
            href={`/moderation/review/pull/${pull.number}`}
            className={cn(
              buttonVariants({
                variant: "outline",
                size: "sm"
              })
            )}
          >
            {t("pulls-open")}
          </Link>
        </div>
      ))}
    </Frame>
  );
};