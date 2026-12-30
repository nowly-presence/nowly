"use client";

import { AnnouncementPanel } from "@/features/staff/review/announcement-panel";
import type { PublishedCodePresence } from "@/features/staff/api";
import { Frame } from "@/features/shell/components/frame";
import { Badge } from "@nowly/ui";
import { useFormatter, useTranslations } from "next-intl";

export const PresencePeekPanel = ({ item, onChanged }: {
  item: PublishedCodePresence;
  onChanged: () => void | Promise<void>;
}) => {
  const t = useTranslations("staff");
  const format = useFormatter();

  return (
    <div className="flex w-full shrink-0 flex-col gap-4 xl:sticky xl:top-6 xl:w-88">
      <Frame title={item.name} description={item.slug} action={<Badge variant="outline">{t("row-kind-code")}</Badge>}>
        <dl className="flex min-w-0 flex-col gap-2 text-sm">
          <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
            <dt className="text-muted-foreground">{t("col-revision")}</dt>
            <dd className="text-foreground">{item.version ? `v${item.version}` : "-"}</dd>
          </div>
          <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
            <dt className="text-muted-foreground">{t("col-author")}</dt>
            <dd className="min-w-0 break-words text-foreground [overflow-wrap:anywhere]">{item.author ?? "-"}</dd>
          </div>
          <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
            <dt className="text-muted-foreground">{t("col-updated")}</dt>
            <dd className="text-foreground">{format.dateTime(new Date(item.updatedAt), { dateStyle: "medium" })}</dd>
          </div>
        </dl>
      </Frame>
      <AnnouncementPanel
        source={{
          kind: "presence",
          slug: item.slug
        }}
        slug={item.slug}
        announcement={item.announcement}
        onChanged={onChanged}
      />
    </div>
  );
};