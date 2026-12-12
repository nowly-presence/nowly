import { RecapButton, RecapKicker, RecapSlide } from "@/features/recap/recap-slide";
import { useI18n } from "@/hooks/i18n-provider";

const GHOST_WIDTHS = ["100%", "70%", "40%"];

export const RecapMissed = ({ year, enabled, onEnable, onClose }: {
  year: number;
  enabled: boolean;
  onEnable: () => void;
  onClose: () => void;
}) => {
  const { t } = useI18n();

  return (
    <RecapSlide
      closeLabel={t("action.close")}
      onClose={onClose}
      footer={
        enabled ? (
          <RecapButton onClick={onClose}>{t("action.close")}</RecapButton>
        ) : (
          <>
            <RecapButton onClick={onEnable}>{t("recap.enableFor", { year: year + 1 })}</RecapButton>
            <p className="text-center text-[13px] text-(--recap-muted)">{t("recap.missedHint")}</p>
          </>
        )
      }
    >
      <RecapKicker>{t("recap.title", { year })}</RecapKicker>
      <h1 className="mt-2 text-[34px] leading-tight font-bold">{t("recap.missedTitle")}</h1>
      <p className="mt-4 text-[17px] text-(--recap-muted)">{enabled ? t("recap.enabledFor", { year: year + 1 }) : t("recap.missedText")}</p>
      <p aria-hidden className="mt-4 text-[104px] leading-none font-black opacity-25">
        ???
      </p>
      <div aria-hidden className="mt-9 flex flex-col gap-6">
        {GHOST_WIDTHS.map((width) => (
          <div key={width} className="flex items-center gap-4">
            <i className="size-11 rounded-xl bg-(--recap-card)" />
            <span className="flex-1">
              <i className="block h-2 rounded-full bg-(--recap-card)" style={{ width }} />
            </span>
          </div>
        ))}
      </div>
    </RecapSlide>
  );
};