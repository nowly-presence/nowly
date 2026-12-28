import { useEffect, useState } from "react";
import { useNow } from "@/hooks/use-now";
import { loadNewYearCountdownPreview, NEW_YEAR_COUNTDOWN_PREVIEW_EVENT, NEW_YEAR_YEAR, newYearStart, type NewYearCountdownPreview } from "@/shared/new-year";

export const useNewYearNow = (intervalMs = 1000): number => {
  const now = useNow(intervalMs);
  const [preview, setPreview] = useState<NewYearCountdownPreview | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const next = await loadNewYearCountdownPreview();
      if (!cancelled) setPreview(next);
    };

    void load();
    const onPreview = () => void load();
    window.addEventListener(NEW_YEAR_COUNTDOWN_PREVIEW_EVENT, onPreview);
    return () => {
      cancelled = true;
      window.removeEventListener(NEW_YEAR_COUNTDOWN_PREVIEW_EVENT, onPreview);
    };
  }, []);

  if (!preview) return now;

  const remaining = preview.remainingMs - (now - preview.setAt);
  return remaining > 0 ? newYearStart(NEW_YEAR_YEAR).getTime() - remaining : newYearStart(NEW_YEAR_YEAR).getTime();
};