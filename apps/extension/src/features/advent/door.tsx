import { PackagePreview } from "@/components/shared/package-preview";
import type { CalendarDoor } from "@/features/advent/calendar-layout";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { cn } from "@/ui/cn";

export type DoorState = "locked" | "ready" | "opening" | "opened";

export const Door = ({ door, state, label, pack, onClick }: {
  door: CalendarDoor;
  state: DoorState;
  label: string;
  pack: CosmeticPackage | undefined;
  onClick: () => void;
}) => {
  const { day, column, row, width, height, paper } = door;
  const closed = state !== "opened";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-disabled={state !== "ready"}
      aria-busy={state === "opening"}
      data-door={day}
      onClick={() => {
        if (state === "ready") onClick();
      }}
      className={cn(
        "adv-door relative overflow-hidden rounded-md",
        closed ? `adv-paper adv-paper-${paper}` : "adv-opened",
        state === "locked" && "adv-locked",
        state === "ready" || state === "opening" ? "cursor-pointer" : "cursor-default",
        state === "opening" && "animate-pulse"
      )}
      style={{
        gridColumn: `${column} / span ${width}`,
        gridRow: `${row} / span ${height}`
      }}
    >
      {closed ? (
        <>
          {state !== "locked" && (
            <>
              <span aria-hidden className="adv-ribbon absolute inset-0" />
              <svg viewBox="0 0 48 34" aria-hidden className={cn("adv-bow absolute left-1/2 -translate-x-1/2", height > 1 && "adv-bow-grand")}>
                <path className="adv-bow-loop" d="M22 17 11 32 10.500 26.500 5 27 17 14ZM26 17 37 32 37.500 26.500 43 27 31 14Z" />
                <path className="adv-bow-loop" d="M23 15C17 3 3-1 2 8S12 23 23 17ZM25 15C31 3 45-1 46 8S36 23 25 17Z" />
                <path className="adv-bow-fold" d="M21 15C16 8 7 5 6.500 9.500S13 17 21 16ZM27 15C32 8 41 5 41.500 9.500S35 17 27 16Z" />
                <rect className="adv-bow-knot" x="19.500" y="11" width="9" height="9" rx="3.500" />
              </svg>
            </>
          )}
          <span className={cn("adv-number relative flex items-center justify-center", height > 1 && "adv-number-grand")}>{day}</span>
        </>
      ) : (
        <>
          <span className="adv-inside absolute inset-0">
            <PackagePreview pack={pack} className="size-full" />
          </span>
          <span className="adv-tag absolute right-1 bottom-1">{day}</span>
        </>
      )}
    </button>
  );
};