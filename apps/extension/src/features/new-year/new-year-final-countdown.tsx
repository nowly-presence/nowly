import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useNewYearNow } from "@/hooks/use-new-year-now";
import { useI18n } from "@/hooks/i18n-provider";
import { NEW_YEAR_REPLAY_EVENT, NEW_YEAR_YEAR, secondsUntilNewYear } from "@/shared/new-year";
import { Badge } from "@/ui/badge";

const FINAL_COUNTDOWN_SECONDS = 60;

const pad = (value: number): string => String(value).padStart(2, "0");

export const NewYearFinalCountdown = () => {
  const { t } = useI18n();
  const now = useNewYearNow();
  const seconds = secondsUntilNewYear(new Date(now));
  const previous = useRef<number | null>(null);

  useEffect(() => {
    if (previous.current !== null && seconds === null) window.dispatchEvent(new Event(NEW_YEAR_REPLAY_EVENT));
    previous.current = seconds;
  }, [seconds]);

  if (seconds === null || seconds > FINAL_COUNTDOWN_SECONDS) return null;

  const label = t("newYear.countdownLabel", {
    days: 0,
    hours: "00",
    minutes: "00",
    seconds: pad(seconds)
  });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-5 bg-tertiary text-on-tertiary"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: "radial-gradient(circle at 50% 45%, var(--primary-soft), transparent 58%)" }}
      />
      <Badge tone="primary" className="relative">
        {NEW_YEAR_YEAR}
      </Badge>
      <div className="relative flex size-64 items-center justify-center rounded-full border border-tertiary-line">
        <span key={seconds} className="text-countdown font-black leading-none tracking-[-0.05em] tabular-nums animate-enter">
          {seconds}
        </span>
      </div>
    </div>,
    document.body
  );
};