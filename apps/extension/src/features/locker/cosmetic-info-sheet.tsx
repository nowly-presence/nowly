import type { CosmeticItem } from "@nowly/shared/cosmetic-offers";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { PackagePreview } from "@/components/shared/package-preview";
import { useI18n } from "@/hooks/i18n-provider";
import { textIn } from "@/shared/cosmetic-locker";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";

const SLOTS = ["theme", "companion", "ambience", "style"] as const;

export const CosmeticInfoSheet = ({ item, pack, active, onClose, onToggle }: {
  item: CosmeticItem | null;
  pack: CosmeticPackage | undefined;
  active: boolean;
  onClose: () => void;
  onToggle: () => void;
}) => {
  const { t, locale } = useI18n();

  if (!item) return null;

  const slot = SLOTS.find((value) => value === item.slot) ?? "style";
  const about = textIn(item.description, locale);

  return (
    <Sheet
      open
      onClose={onClose}
      title={textIn(item.name, locale)}
      closeLabel={t("action.close")}
      footer={
        <Button className="flex-1" disabled={!pack} onClick={onToggle}>
          {t(active ? "locker.unequip" : "locker.equip")}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="aspect-[16/10] overflow-hidden rounded-lg">
          <PackagePreview pack={pack} className="size-full" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-label-md text-muted">{t(`locker.slot.${slot}`)}</p>
          {about && <p className="text-body-sm text-muted">{about}</p>}
        </div>
      </div>
    </Sheet>
  );
};