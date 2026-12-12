import { useState } from "react";
import { RecapShareSlide } from "@/features/recap/recap-share-slide";
import { ServiceRanking, ServiceTile } from "@/features/recap/recap-services";
import { RecapButton, RecapKicker, RecapSlide, type RecapHue } from "@/features/recap/recap-slide";
import { useRecapLabels } from "@/features/recap/use-recap-labels";
import { useI18n } from "@/hooks/i18n-provider";
import type { RecapSummary } from "@/shared/recap";
import { cn } from "@/ui/cn";

const PAGES = ["reveal", "hours", "top", "ranking", "moment", "share"] as const;
const HUES: Record<Exclude<(typeof PAGES)[number], "share">, RecapHue> = {
  reveal: "teal",
  hours: "teal",
  top: "red",
  ranking: "violet",
  moment: "amber"
};
const BIG = "font-black tracking-[-0.03em] leading-none";

export const RecapStory = ({ summary, onClose }: {
  summary: RecapSummary;
  onClose: () => void;
}) => {
  const { t, locale } = useI18n();
  const labels = useRecapLabels(summary);
  const [index, setIndex] = useState(0);
  const page = PAGES[index];
  const first = labels.services[0];
  const peak = Math.max(...summary.months, 1);
  const lastDay = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long"
  }).format(new Date(summary.year, 11, 31));

  if (page === "share") return <RecapShareSlide summary={summary} onClose={onClose} onReplay={() => setIndex(0)} />;

  return (
    <RecapSlide
      key={page}
      step={index || undefined}
      hue={HUES[page]}
      closeLabel={t("action.close")}
      onClose={onClose}
      footer={
        <>
          <RecapButton onClick={() => setIndex(index + 1)}>
            {t(page === "reveal" ? "recap.discover" : page === "moment" ? "recap.seeImage" : "recap.next")}
          </RecapButton>
          {page === "reveal" && <p className="text-center text-[13px] text-(--recap-muted)">{t("recap.until", { date: lastDay })}</p>}
        </>
      }
    >
      {page === "reveal" && (
        <>
          <p className={cn(BIG, "mt-10 text-[112px]")}>{summary.year}</p>
          <h1 className="mt-3 text-[34px] leading-tight font-bold">{t("recap.ready")}</h1>
          <div className="mt-9 flex gap-2.5">
            {labels.services.map((service) => (
              <ServiceTile key={service.slug} slug={service.slug} name={service.name} color={service.color} size={56} className="min-w-0 shrink" />
            ))}
          </div>
        </>
      )}
      {page === "hours" && (
        <>
          <RecapKicker>{t("recap.shared")}</RecapKicker>
          <p className={cn(BIG, "mt-2 text-[104px]")}>{labels.totalHours}</p>
          <p className="mt-1 text-[19px] text-(--recap-muted)">{t("recap.hoursOnDiscord")}</p>
          <div aria-hidden className="mt-9 flex h-40 items-end gap-1">
            {summary.months.map((minutes, month) => (
              <span key={month} className="flex h-full flex-1 flex-col items-center justify-end gap-2 text-[11px] text-(--recap-muted)">
                <i
                  className={cn("w-full rounded-md bg-(--recap-accent)", month !== summary.topMonth && "opacity-20")}
                  style={{ height: `${(minutes / peak) * 100}%` }}
                />
                {labels.month(month, "narrow")}
              </span>
            ))}
          </div>
          <p className="mt-4 text-[17px]">{t("recap.bestMonth", { month: labels.month(summary.topMonth, "long") })}</p>
        </>
      )}
      {page === "top" && first && (
        <>
          <RecapKicker>{t("recap.topService")}</RecapKicker>
          <ServiceTile slug={first.slug} name={first.name} color={first.color} size={170} className="mt-10" />
          <p className={cn(BIG, "mt-7 text-[56px] break-words")}>{first.name}</p>
          <p className="mt-4 text-[18px]">
            <b>{first.time}</b>, {t("recap.topShare", { percent: labels.topPercent })}
          </p>
        </>
      )}
      {page === "ranking" && (
        <>
          <RecapKicker>{t("recap.yourYear")}</RecapKicker>
          <h1 className="mt-2 text-[34px] leading-tight font-bold">{t("recap.topTitle", { count: labels.services.length })}</h1>
          <ServiceRanking services={labels.services} />
        </>
      )}
      {page === "moment" && (
        <>
          <RecapKicker>{t("recap.favoriteHour")}</RecapKicker>
          <p className={cn(BIG, "mt-2 text-[104px]")}>{t("recap.hoursShort", { hours: summary.favoriteHour })}</p>
          <p className="mt-3 text-[18px]">{labels.dayPart}</p>
          <RecapKicker>{t("recap.recordDay")}</RecapKicker>
          <p className={cn(BIG, "mt-2 text-[76px]")}>{labels.recordDuration}</p>
          <p className="mt-3 text-[18px]">{labels.recordDate}</p>
        </>
      )}
    </RecapSlide>
  );
};