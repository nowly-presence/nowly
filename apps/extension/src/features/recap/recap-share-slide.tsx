import { useEffect, useState } from "react";
import { RecapButton, RecapSlide, RECAP_STEPS } from "@/features/recap/recap-slide";
import { useRecapLabels } from "@/features/recap/use-recap-labels";
import { useI18n } from "@/hooks/i18n-provider";
import { renderRecapImage } from "@/lib/recap-image";
import type { RecapSummary } from "@/shared/recap";
import { Skeleton } from "@/ui/skeleton";

const IMAGE_SERVICES = 3;

export const RecapShareSlide = ({ summary, onClose, onReplay }: {
  summary: RecapSummary;
  onClose: () => void;
  onReplay: () => void;
}) => {
  const { t } = useI18n();
  const { imageServices, totalHours } = useRecapLabels(summary);
  const [url, setUrl] = useState<string | null>(null);
  const content = JSON.stringify({
    title: t("recap.imageTitle", { year: summary.year }),
    hours: String(totalHours),
    hoursLabel: t("recap.imageHours"),
    footer: t("recap.imageFooter"),
    services: imageServices.slice(0, IMAGE_SERVICES)
  });

  useEffect(() => {
    let cancelled = false;
    let created: string | null = null;

    void renderRecapImage(JSON.parse(content)).then((blob) => {
      if (cancelled || !blob) return;

      created = URL.createObjectURL(blob);
      setUrl(created);
    });

    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [content]);

  const save = () => {
    if (!url) return;

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `nowly-recap-${summary.year}.png`;
    anchor.click();
  };

  return (
    <RecapSlide
      step={RECAP_STEPS}
      closeLabel={t("action.close")}
      onClose={onClose}
      footer={
        <>
          <RecapButton onClick={save} disabled={!url}>
            {t("recap.saveImage")}
          </RecapButton>
          <RecapButton onClick={onReplay} quiet>
            {t("recap.replay")}
          </RecapButton>
        </>
      }
    >
      {url ? (
        <img
          src={url}
          alt={t("recap.imageTitle", { year: summary.year })}
          className="mx-auto mt-6 max-h-[60vh] max-w-full rounded-[20px] border border-(--recap-tile)"
        />
      ) : (
        <Skeleton className="mx-auto mt-6 aspect-4/5 w-4/5 rounded-[20px]" />
      )}
    </RecapSlide>
  );
};