import { CountdownIcon } from "@/components/shared/countdown-icon";
import { NewYearIcon } from "@/components/shared/new-year-icon";
import { useNewYearNow } from "@/hooks/use-new-year-now";
import { useI18n } from "@/hooks/i18n-provider";
import { countdownUntilNewYear, isNewYearCountdownWindow, requestNewYearReplay } from "@/shared/new-year";

const pad = (value: number): string => String(value).padStart(2, "0");

export const NewYearCountdown = () => {
  const { t } = useI18n();
  const now = useNewYearNow();
  const date = new Date(now);

  if (!isNewYearCountdownWindow(date)) return null;

  const countdown = countdownUntilNewYear(date);

  if (!countdown) {
    const label = t("settings.replayNewYear");
    return (
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => void requestNewYearReplay()}
        className="flex h-8 shrink-0 items-center rounded-full border border-line bg-surface px-2 text-primary transition-colors hover:border-line-strong"
      >
        <NewYearIcon className="h-3.5 w-auto aspect-[1260/648]" />
      </button>
    );
  }

  const hours = pad(countdown.hours);
  const minutes = pad(countdown.minutes);
  const seconds = pad(countdown.seconds);
  const label = t("newYear.countdownLabel", {
    days: countdown.days,
    hours,
    minutes,
    seconds
  });

  return (
    <span
      role="timer"
      aria-label={label}
      title={label}
      className="flex h-8 shrink-0 items-center gap-1 rounded-full border border-line bg-surface px-2 text-label-sm font-medium text-ink tabular-nums"
    >
      <CountdownIcon className="h-3.5 w-auto aspect-[1260/648] text-primary" />
      <span>
        {t("newYear.countdownDays", { days: countdown.days })} {`${hours}:${minutes}:${seconds}`}
      </span>
    </span>
  );
};