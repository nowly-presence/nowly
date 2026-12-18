import type { CosmeticVariant } from "@nowly/shared/cosmetic-packages";
import { useI18n } from "@/hooks/i18n-provider";
import { textIn } from "@/shared/cosmetic-locker";
import { cn } from "@/ui/cn";

const DEFAULT_SWATCH_BACKGROUND = "linear-gradient(135deg, #ffffff 42%, #ef4444 42% 58%, #ffffff 58%)";

export const VariantSwatches = ({ variants, selected, onSelect, onDefault, className }: {
  variants: CosmeticVariant[];
  selected: string | undefined;
  onSelect: (id: string) => void;
  onDefault?: () => void;
  className?: string;
}) => {
  const { t, locale } = useI18n();

  if (variants.length === 0) return null;

  return (
    <div role="group" aria-label={t("cosmetics.variant.group")} className={cn("flex flex-wrap justify-center gap-1.5", className)}>
      {onDefault && (
        <button
          type="button"
          title={t("cosmetics.variant.default")}
          aria-label={t("cosmetics.variant.default")}
          aria-pressed={selected === undefined}
          onClick={onDefault}
          style={{ background: DEFAULT_SWATCH_BACKGROUND }}
          className={cn(
            "relative size-5 rounded-full border border-line-strong transition-[transform,margin] duration-200 hover:scale-110",
            selected === undefined && "z-10 ring-2 ring-ink ring-offset-1 ring-offset-surface"
          )}
        />
      )}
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