import { RiCheckLine, RiInformationLine } from "@remixicon/react";
import type { CosmeticRarity } from "@nowly/shared/cosmetic-offers";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { PackagePreview } from "@/components/shared/package-preview";
import { VariantSwatches } from "@/components/shared/variant-swatches";
import { useI18n } from "@/hooks/i18n-provider";
import { cn } from "@/ui/cn";

const RARITY_BACKGROUNDS: Record<CosmeticRarity, string> = {
  common: "from-slate-400/15",
  uncommon: "from-emerald-500/20",
  rare: "from-sky-500/25",
  epic: "from-violet-500/30",
  legendary: "from-amber-400/30",
  mythic: "from-rose-500/30",
  exalted: "from-cyan-400/30",
  exotic: "from-orange-500/30",
  transcendent: "from-fuchsia-500/35",
  unique: "from-yellow-300/35",
  exclusive: "from-red-500/35"
};

export const LockerCard = ({ name, rarity, pack, active, variant, onToggle, onVariant, onInfo }: {
  name: string;
  rarity: CosmeticRarity;
  pack: CosmeticPackage | undefined;
  active: boolean;
  variant: string | undefined;
  onToggle: () => void;
  onVariant: (id: string) => void;
  onInfo: () => void;
}) => {
  const { t } = useI18n();

  return (
    <div
      className={cn(
        "group relative flex h-full w-full flex-col overflow-hidden rounded-lg border-2 bg-surface bg-linear-to-b to-surface text-left",
        RARITY_BACKGROUNDS[rarity],
        active ? "border-primary" : "border-line"
      )}
    >
      <button type="button" tabIndex={-1} aria-hidden disabled={!pack} onClick={onToggle} className="block h-28 w-full overflow-hidden disabled:opacity-60">
        <PackagePreview pack={pack} className="size-full transition-transform duration-300 group-hover:scale-105" />
      </button>
      <div className="flex flex-1 items-start gap-1.5 p-2">
        <button
          type="button"
          aria-pressed={active}
          disabled={!pack}
          onClick={onToggle}
          className="flex min-w-0 flex-1 flex-col gap-0.5 text-left disabled:opacity-60"
        >
          <span className="truncate text-label-md font-medium text-ink">{name}</span>
          <span className="text-label-md text-muted">{t(!pack ? "locker.loading" : active ? "locker.equipped" : "locker.equip")}</span>
        </button>
      </div>
      <VariantSwatches
        variants={pack?.manifest.variants ?? []}
        selected={variant}
        onSelect={onVariant}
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
      {active && <RiCheckLine aria-hidden className="pointer-events-none absolute top-1.5 right-1.5 size-5 rounded-full bg-primary p-0.5 text-on-primary" />}
    </div>
  );
};