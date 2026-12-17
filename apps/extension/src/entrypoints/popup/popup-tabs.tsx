import { RiHome5Fill, RiHome5Line, RiStore2Fill, RiStore2Line } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { cn } from "@/ui/cn";

export type PopupTab = "activity" | "store";

export const PopupTabs = ({ value, onChange }: {
  value: PopupTab;
  onChange: (tab: PopupTab) => void;
}) => {
  const { t } = useI18n();
  const items = [
    {
      value: "activity" as const,
      label: t("nav.activity"),
      icon: <RiHome5Line />,
      activeIcon: <RiHome5Fill />
    },
    {
      value: "store" as const,
      label: t("nav.library"),
      icon: <RiStore2Line />,
      activeIcon: <RiStore2Fill />
    }
  ];

  return (
    <nav aria-label={t("nav.label")} className="relative z-30 flex shrink-0 gap-1 border-t border-line bg-bar p-1.5 backdrop-blur-md">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          aria-current={item.value === value ? "page" : undefined}
          onClick={() => onChange(item.value)}
          className={cn(
            "flex h-10 flex-1 items-center justify-center gap-2 rounded-md text-label-lg font-medium transition-colors [&_svg]:size-[18px]",
            item.value === value ? "bg-hover text-ink" : "text-muted hover:bg-hover hover:text-ink"
          )}
        >
          {item.value === value ? item.activeIcon : item.icon}
          {item.label}
        </button>
      ))}
    </nav>
  );
};