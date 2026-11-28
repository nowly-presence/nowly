import { useState, type CSSProperties, type ReactNode } from "react";
import { RiCheckLine } from "@remixicon/react";
import { PresenceIcon } from "@/components/shared/presence-icon";
import { useI18n } from "@/hooks/i18n-provider";
import type { PresenceView } from "@/lib/presence-view";
import { cn } from "@/ui/cn";
import type { LibraryCategory } from "@/features/library/library-catalog";

const ORBIT_SLOTS = 17;
const ORBIT_ICON_SIZE = 28;

export const LibraryCategoryCard = ({ category, icon, label, presences, selected, onChoose }: {
  category: LibraryCategory;
  icon: ReactNode;
  label: string;
  presences: PresenceView[];
  selected: boolean;
  onChoose: () => void;
}) => {
  const { t } = useI18n();
  const [active, setActive] = useState(false);
  const orbit = presences.length > 0 ? Array.from({ length: ORBIT_SLOTS }, (_, index) => presences[index % presences.length]) : [];
  const hidden = cn("transition-opacity duration-200", active && "motion-safe:opacity-0");
  const orbitStyle = (
    index: number
  ): CSSProperties & {
    "--angle": string;
  } => ({ "--angle": `${(index * 360) / ORBIT_SLOTS}deg` });

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onChoose}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      className={cn(
        "relative flex flex-col items-start gap-3 overflow-hidden rounded-sm border bg-surface p-4 text-left transition-colors hover:bg-hover active:bg-press",
        `category-${category}`,
        selected ? "border-primary" : "border-line"
      )}
    >
      {active && (
        <span aria-hidden className="pointer-events-none absolute inset-0 animate-fade motion-reduce:hidden">
          <span className="category-tile absolute bottom-3 left-3 flex size-9 items-center justify-center rounded-lg">{icon}</span>
          {orbit.map((presence, index) => (
            <span key={index} className="category-orbit absolute -bottom-3.5 -left-3.5" style={orbitStyle(index)}>
              <PresenceIcon slug={presence.slug} name={presence.name} color={presence.color} size={ORBIT_ICON_SIZE} />
            </span>
          ))}
        </span>
      )}
      <span className={cn("flex w-full items-start justify-between gap-2", hidden)}>
        <span className="category-tile flex size-9 shrink-0 items-center justify-center rounded-lg">{icon}</span>
        {selected && <RiCheckLine className="shrink-0 text-primary" />}
      </span>
      <span className={cn("flex w-full min-w-0 flex-col", hidden)}>
        <span className="text-label-lg font-medium text-ink">{label}</span>
        <span className="text-label-md text-muted">{t("library.count", { count: presences.length })}</span>
      </span>
    </button>
  );
};