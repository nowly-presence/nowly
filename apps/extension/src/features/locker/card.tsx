import { RiCheckLine, RiInformationLine } from "@remixicon/react";
import type { CosmeticRarity } from "@nowly/shared/cosmetic-offers";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { PackagePreview } from "@/components/shared/package-preview";
import { VariantSwatches } from "@/components/shared/variant-swatches";
import { useI18n } from "@/hooks/i18n-provider";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";

const RARITY_DOTS: Record<CosmeticRarity, string> = {
  common: "bg-slate-400",
  uncommon: "bg-emerald-500",
  rare: "bg-sky-500",
  epic: "bg-violet-500",
  legendary: "bg-amber-400",
  mythic: "bg-rose-500",
  exalted: "bg-cyan-400",
  exotic: "bg-orange-500",
  transcendent: "bg-fuchsia-500",
  unique: "bg-yellow-300",
  exclusive: "bg-red-500"
};

export const LockerCard = ({ name, rarity, pack, active, variant, onToggle, onVariant, onDefaultVariant, onInfo }: {
  name: string;
  rarity: CosmeticRarity;
  pack: CosmeticPackage | undefined;
  active: boolean;
  variant: string | undefined;
  onToggle: () => void;
  onVariant: (id: string) => void;
  onDefaultVariant: () => void;
  onInfo: () => void;
}) => {
  const { t } = useI18n();
  const variants = pack?.manifest.variants ?? [];
  const hasVariants = variants.length > 0;

  return (
    <div
      className={cn(
        "group relative flex h-full w-full flex-col overflow-hidden rounded-lg border-2 bg-surface text-left",
        active ? "border-primary" : "border-line"
      )}
    >
      <button type="button" tabIndex={-1} aria-hidden disabled={!pack} onClick={onToggle} className="block h-28 w-full overflow-hidden disabled:opacity-60">
        <PackagePreview pack={pack} className="size-full transition-transform duration-300 group-hover:scale-105" />
      </button>
      <div className="flex flex-1 flex-col gap-2 p-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-label-md font-medium text-ink">{name}</span>
          <span className="flex items-center gap-1.5 text-label-md text-muted">
            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", RARITY_DOTS[rarity])} />
            <span className="truncate">{t(`locker.rarity.${rarity}`)}</span>
          </span>
        </div>
        <Button
          size="sm"
          variant={active ? "primary" : "secondary"}
          aria-pressed={active}
          aria-label={active ? t("locker.unequip") : undefined}
          disabled={!pack}
          onClick={onToggle}
          className="group/equip mt-auto w-full"
        >
          {active ? (
            <>
              <span className="flex items-center gap-1.5 group-hover/equip:hidden">
                <RiCheckLine aria-hidden className="size-4" />
                {t("locker.equipped")}
              </span>
              <span className="hidden group-hover/equip:inline">{t("locker.unequip")}</span>
            </>
          ) : (
            t(!pack ? "locker.loading" : "locker.equip")
          )}
        </Button>
      </div>
      <VariantSwatches
        variants={variants}
        selected={variant}
        onSelect={onVariant}
        onDefault={hasVariants ? onDefaultVariant : undefined}
        className="absolute top-[82px] right-1.5 flex-nowrap justify-end gap-0 rounded-full bg-black/55 p-1 backdrop-blur-sm [&>button]:size-4 [&>button]:border-white/70 [&>button:not(:first-child)]:-ml-2 group-hover:[&>button:not(:first-child)]:ml-0.5"
      />
      <button
        type="button"
        aria-label={t("locker.info")}
        onClick={onInfo}
        className="absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded-full bg-surface/85 text-ink backdrop-blur-sm transition-colors hover:bg-surface"
      >
        <RiInformationLine aria-hidden className="size-4" />
      </button>
    </div>
  );
};