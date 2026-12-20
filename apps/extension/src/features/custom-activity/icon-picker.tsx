import { useState } from "react";
import { RiCheckLine, RiPaletteLine, RiShuffleLine } from "@remixicon/react";
import { CustomActivityIconGlyph, CustomActivityGlyph } from "@/components/shared/custom-activity-artwork";
import { useI18n } from "@/hooks/i18n-provider";
import { ACTIVITY_ICON_COLORS, ACTIVITY_ICON_KEYS } from "@nowly/shared/activity-icons";
import { randomIconImage } from "@/shared/custom-activity";
import type { CustomImage } from "@/shared/types";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Sheet } from "@/ui/sheet";

type IconImage = Extract<
  CustomImage,
  {
    kind: "icon";
  }
>;

const PREVIEW_SIZE = 56;

export const CustomIconPicker = ({ value, onChange }: {
  value: IconImage;
  onChange: (image: IconImage) => void;
}) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <CustomActivityGlyph color={value.color} icon={value.icon} size={PREVIEW_SIZE} rounded="rounded-md" />
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="secondary" icon={<RiPaletteLine />} onClick={() => setOpen(true)}>
              {t("custom.appearance.customize")}
            </Button>
            <Button size="sm" variant="secondary" icon={<RiShuffleLine />} onClick={() => onChange(randomIconImage())}>
              {t("custom.appearance.shuffle")}
            </Button>
          </div>
          <span className="text-label-sm text-muted">{t("custom.image.iconHint")}</span>
        </div>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("custom.appearance.customize")} closeLabel={t("action.close")}>
        <div className="flex flex-col gap-4">
          <div role="radiogroup" aria-label={t("custom.appearance.color")} className="flex flex-wrap gap-2">
            {ACTIVITY_ICON_COLORS.map((color) => {
              const selected = value.color === color;
              return (
                <button
                  key={color}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={color}
                  onClick={() => onChange({ ...value, color })}
                  style={{ backgroundColor: color }}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full text-white transition-transform hover:scale-105",
                    selected && "ring-2 ring-ink ring-offset-2 ring-offset-surface"
                  )}
                >
                  {selected && <RiCheckLine />}
                </button>
              );
            })}
          </div>
          <div role="radiogroup" aria-label={t("custom.appearance.icon")} className="grid grid-cols-8 gap-1.5">
            {ACTIVITY_ICON_KEYS.map((icon) => {
              const selected = value.icon === icon;
              return (
                <button
                  key={icon}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={t(`custom.icon.${icon}`)}
                  title={t(`custom.icon.${icon}`)}
                  onClick={() => onChange({ ...value, icon })}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-md border transition-colors",
                    selected ? "border-transparent text-white" : "border-line text-muted hover:border-line-strong hover:text-ink"
                  )}
                  style={selected ? { backgroundColor: value.color } : undefined}
                >
                  <CustomActivityIconGlyph icon={icon} className="size-[18px]" />
                </button>
              );
            })}
          </div>
        </div>
      </Sheet>
    </div>
  );
};