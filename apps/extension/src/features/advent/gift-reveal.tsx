import type { CosmeticItem } from "@nowly/shared/cosmetic-offers";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { PackagePreview } from "@/components/shared/package-preview";
import { GiftModel } from "@/features/advent/gift-model";
import { useI18n } from "@/hooks/i18n-provider";
import { textIn } from "@/shared/cosmetic-locker";

const SLOTS = ["theme", "companion", "ambience", "style"] as const;

export const GiftReveal = ({ item, pack, skin = 0 }: {
  item: CosmeticItem;
  pack: CosmeticPackage | undefined;
  skin?: number;
}) => {
  const { t, locale } = useI18n();
  const slot = SLOTS.find((value) => value === item.slot) ?? "style";
  const about = textIn(item.description, locale);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg">
        <PackagePreview pack={pack} className="size-full" />
        <div aria-hidden className="cos-unwrap pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative w-28">
            <div className="cos-box">
              <GiftModel part="box" skin={skin} />
            </div>
            <div className="cos-lid absolute inset-0">
              <GiftModel part="lid" skin={skin} />
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-label-md text-muted">{t(`locker.slot.${slot}`)}</p>
        <p className="text-headline-sm font-medium text-ink">{textIn(item.name, locale)}</p>
        {about && <p className="text-body-sm text-muted">{about}</p>}
      </div>
    </div>
  );
};