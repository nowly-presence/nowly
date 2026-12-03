import { RiCheckLine } from "@remixicon/react";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { PackagePreview } from "@/components/shared/package-preview";
import { VariantSwatches } from "@/components/shared/variant-swatches";
import { useI18n } from "@/hooks/i18n-provider";
import { cn } from "@/ui/cn";

export const LockerCard = ({ name, pack, active, variant, onToggle, onVariant }: {
  name: string;
  pack: CosmeticPackage | undefined;
  active: boolean;
  variant: string | undefined;
  onToggle: () => void;
  onVariant: (id: string) => void;
}) => {
  const { t } = useI18n();

  return (
    <div
      className={cn(
        "group relative flex h-full w-full flex-col overflow-hidden rounded-lg border-2 bg-surface text-center transition-transform duration-200 hover:-translate-y-0.5",
        active ? "border-primary" : "border-line"
      )}
    >
      <button type="button" aria-pressed={active} disabled={!pack} onClick={onToggle} className="flex flex-1 flex-col text-center disabled:opacity-60">
        <span className="block h-28 w-full overflow-hidden">
          <PackagePreview pack={pack} className="size-full transition-transform duration-300 group-hover:scale-105" />
        </span>
        <span className="flex flex-1 flex-col gap-0.5 p-2">
          <span className="text-label-md font-medium text-ink">{name}</span>
          <span className="text-label-md text-muted">{t(!pack ? "locker.loading" : active ? "locker.equipped" : "locker.equip")}</span>
        </span>
      </button>
      {active && <RiCheckLine aria-hidden className="pointer-events-none absolute top-1.5 right-1.5 size-5 rounded-full bg-primary p-0.5 text-on-primary" />}
      <VariantSwatches variants={pack?.manifest.variants ?? []} selected={variant} onSelect={onVariant} className="px-2 pb-2.5" />
    </div>
  );
};