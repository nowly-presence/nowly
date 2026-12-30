"use client";

import type { OpenPull, PullState } from "@/features/staff/pulls/api";
import { Frame } from "@/features/shell/components/frame";
import { Link } from "@/i18n/navigation";
import { Badge } from "@nowly/ui";
import { buttonVariants } from "@nowly/ui/button-variants";
import { RiExternalLinkLine } from "@nowly/ui/icons";
import { cn } from "@nowly/ui/utils";
import { useFormatter, useTranslations } from "next-intl";

const STATE_TONE: Record<PullState, "default" | "secondary" | "destructive" | "outline"> = {
  open: "default",
  draft: "secondary",
  closed: "destructive",
  merged: "outline"
};

export const PullPeekPanel = ({ pull }: {
  pull: OpenPull;
}) => {
  const t = useTranslations("staff");
  const account = useTranslations("accountPage");
  const format = useFormatter();

  return (
    <Frame
      className="w-full shrink-0 xl:sticky xl:top-6 xl:w-88"
      title={pull.title}
      description={[`#${pull.number}`, pull.author ? account("by-author", { name: pull.author.login }) : null].filter(Boolean).join(", ")}
      action={<Badge variant={STATE_TONE[pull.state]}>{t(`pull-state-${pull.state}`)}</Badge>}
      footer={
        <div className="flex w-full flex-wrap gap-2">
          <Link href={`/moderation/review/pull/${pull.number}`} className={cn(buttonVariants(), "w-full")}>
            {t("pulls-open")}
          </Link>
          <a href={pull.url} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "outline" }), "flex-1")}>
            {t("pull-github")}
            <RiExternalLinkLine data-icon="inline-end" />
          </a>
        </div>
      }
    >
      <p className="text-xs text-muted-foreground">{format.dateTime(new Date(pull.updatedAt), { dateStyle: "medium" })}</p>
      {pull.labels.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {pull.labels.map((label) => (
            <Badge key={label} variant="secondary">
              {label}
            </Badge>
          ))}
        </div>
      ) : null}
    </Frame>
  );
};