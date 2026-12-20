import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/ui/cn";
import { SheetContext } from "@/components/shared/screen";

const CLOSE_DISTANCE_PX = 110;
const CLOSE_VELOCITY = 0.6;
const SETTLE_MS = 240;
const EXPAND_DISTANCE_PX = 40;
const DRAG_START_PX = 6;
const GRAB_SELECTOR = "[data-sheet-grab]";
const CONTROL_SELECTOR = "button, a, input, textarea, select";

export const SheetLayer = ({ active, closeLabel, onClose, header, peek = false, onExpand, children }: {
  active: boolean;
  closeLabel: string;
  onClose: () => void;
  header?: ReactNode;
  peek?: boolean;
  onExpand?: () => void;
  children: ReactNode;
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    startY: number;
    startAt: number;
    distance: number;
    base: number;
    travel: number;
  } | null>(null);

  const place = (distance: number, animate: boolean) => {
    const panel = panelRef.current;
    const scrim = scrimRef.current;

    if (!panel || !scrim) return;

    const transition = animate ? `transform ${SETTLE_MS}ms ease-out` : "none";
    panel.style.transition = transition;
    panel.style.transform = distance > 0 ? `translateY(${distance}px)` : "";
    scrim.style.transition = animate ? `opacity ${SETTLE_MS}ms ease-out` : "none";
    scrim.style.opacity = String(Math.max(0, 1 - distance / panel.offsetHeight));
  };

  useEffect(() => {
    const panel = panelRef.current;
    const top = headerRef.current;

    if (panel && top) place(peek ? panel.offsetHeight - top.offsetHeight : 0, true);
  }, [peek]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element) || !event.target.closest(GRAB_SELECTOR) || event.target.closest(CONTROL_SELECTOR)) return;

    drag.current = {
      startY: event.clientY,
      startAt: event.timeStamp,
      distance: 0,
      base: peek && panelRef.current && headerRef.current ? panelRef.current.offsetHeight - headerRef.current.offsetHeight : 0,
      travel: 0
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;

    const dy = event.clientY - drag.current.startY;

    drag.current.travel = Math.max(drag.current.travel, Math.abs(dy));

    drag.current.distance = peek ? Math.min(0, dy) : Math.max(0, dy);
    place(drag.current.base + drag.current.distance, false);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    drag.current = null;

    if (!current) return;

    if (peek) {
      if (current.travel < DRAG_START_PX) {
        onExpand?.();
        return;
      }

      const up = -current.distance;
      const upVelocity = up / Math.max(1, event.timeStamp - current.startAt);

      if (up > EXPAND_DISTANCE_PX || (up > 16 && upVelocity > CLOSE_VELOCITY)) onExpand?.();
      else place(current.base, true);

      return;
    }

    const velocity = current.distance / Math.max(1, event.timeStamp - current.startAt);

    if (current.distance > CLOSE_DISTANCE_PX || (current.distance > 24 && velocity > CLOSE_VELOCITY)) {
      place(panelRef.current?.offsetHeight ?? 800, true);
      window.setTimeout(onClose, SETTLE_MS);
      return;
    }

    place(0, true);
  };

  return (
    <div
      inert={!active}
      aria-hidden={!active}
      className={cn(active ? "absolute inset-0 z-45" : "invisible absolute inset-0 z-0", peek && "pointer-events-none")}
    >
      <div ref={scrimRef} className={cn("absolute inset-0", peek && "invisible")}>
        <button type="button" aria-label={closeLabel} onClick={onClose} className="absolute inset-0 animate-fade bg-overlay/45" />
      </div>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="pointer-events-auto absolute inset-x-0 top-10 bottom-0 flex animate-sheet flex-col overflow-hidden rounded-t-2xl border border-b-0 border-line bg-canvas"
      >
        <div ref={headerRef} data-sheet-grab className={cn("shrink-0 touch-none select-none", peek ? "cursor-pointer" : "cursor-grab active:cursor-grabbing")}>
          <div className="flex h-5 justify-center pt-2">
            <div className="h-1 w-9 rounded-full bg-line-strong" />
          </div>
          {header}
        </div>
        <div inert={peek} className="scroll-thin min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          <SheetContext.Provider value>{children}</SheetContext.Provider>
        </div>
      </div>
    </div>
  );
};