import { useI18n } from "@/hooks/i18n-provider";
import type { RecapSummary } from "@/shared/recap";

const MINUTES_PER_HOUR = 60;
const FALLBACK_COLOR = "var(--recap-accent)";
const IMAGE_FALLBACK_COLOR = "#22d3ee";

const DAY_PARTS = [
  {
    until: 5,
    key: "recap.night"
  },
  {
    until: 12,
    key: "recap.morning"
  },
  {
    until: 18,
    key: "recap.afternoon"
  },
  {
    until: 23,
    key: "recap.evening"
  },
  {
    until: 24,
    key: "recap.night"
  }
] as const;

export const useRecapLabels = (summary: RecapSummary) => {
  const { t, locale } = useI18n();
  const top = summary.services[0]?.minutes ?? 1;
  const month = (index: number, style: "long" | "narrow") => new Intl.DateTimeFormat(locale, { month: style }).format(new Date(summary.year, index, 1));
  const wholeHours = (minutes: number) => Math.round(minutes / MINUTES_PER_HOUR);
  const services = summary.services.map((service) => ({
    ...service,
    color: service.color ?? FALLBACK_COLOR,
    time: t("recap.hoursShort", { hours: wholeHours(service.minutes) }),
    share: service.minutes / top
  }));

  return {
    services,
    imageServices: services.map((service) => ({
      ...service,
      color: summary.services.find((entry) => entry.slug === service.slug)?.color ?? IMAGE_FALLBACK_COLOR
    })),
    totalHours: wholeHours(summary.total),
    topPercent: Math.round((top / summary.total) * 100),
    month,
    dayPart: t(DAY_PARTS.find((part) => summary.favoriteHour < part.until)?.key ?? "recap.night"),
    recordDuration: t("recap.duration", {
      hours: Math.floor(summary.record.minutes / MINUTES_PER_HOUR),
      minutes: String(summary.record.minutes % MINUTES_PER_HOUR).padStart(2, "0")
    }),
    recordDate: new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long"
    }).format(new Date(summary.year, summary.record.month, summary.record.day))
  };
};