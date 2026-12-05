import type { CosmeticVariant } from "@nowly/shared/cosmetic-packages";
import { useI18n } from "@/hooks/i18n-provider";
import { textIn } from "@/shared/cosmetic-locker";
import { cn } from "@/ui/cn";

export const VariantSwatches = ({ variants, selected, onSelect, className }: {
  variants: CosmeticVariant[];
  selected: string | undefined;
  onSelect: (id: string) => void;
  className?: string;
}) => {
  const { t, locale } = useI18n();

  if (variants.length === 0) return null;

  return (
    <div role="group" aria-label={t("cosmetics.variant.group")} className={cn("flex flex-wrap justify-center gap-1.5", className)}>
      {variants.map(({ id, name, color }) => {
        const label = textIn(name, locale);

        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={selected === id}
            onClick={() => onSelect(id)}
            style={{ backgroundColor: color }}
            className={cn(
              "relative size-5 rounded-full border border-line-strong transition-[transform,margin] duration-200 hover:scale-110",
              selected === id && "z-10 ring-2 ring-ink ring-offset-1 ring-offset-surface"
            )}
          />
        );
      })}
    </div>
  );
};