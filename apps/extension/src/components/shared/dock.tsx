import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, domMax, LayoutGroup, LazyMotion, m, MotionConfig } from "motion/react";
import type { DockLayout } from "@/shared/dock-layout";
import { cn } from "@/ui/cn";
import { useDockDrag } from "@/components/shared/use-dock-drag";
import { DockArtRing, type DockArt } from "@/components/shared/dock-art";

type DockItem<T extends string> = {
  value: T;
  label: string;
  icon: ReactNode;
  activeIcon: ReactNode;
  badge?: number;
  dimmed?: boolean;
  hoverIcon?: ReactNode;
  art?: DockArt;
  wrap?: (button: ReactNode) => ReactNode;
};

export type DockAction<T extends string> = {
  anchor: T;
  label: string;
  icon: ReactNode;
  onClick: () => void;
};

type DockProps<T extends string> = {
  items: DockItem<T>[];
  value: T | null;
  inline?: boolean;
  onChange: (value: T) => void;
  label: string;
  layout: DockLayout<T>;
  onLayoutChange: (layout: DockLayout<T>) => void;
  action?: DockAction<T>;
};

const ITEM_CHROME = 18 + 8 + 28;
const ICON_ITEM_WIDTH = 34;
const GROUP_GAP = 8;
const GROUP_PADDING = 8;
const ITEM_GAP = 4;
const LIFT_PX = 6;
const REFLOW = {
  type: "spring",
  stiffness: 520,
  damping: 40
} as const;

const GLIDE = {
  type: "spring",
  bounce: 0.1,
  duration: 0.4
} as const;

const HIDE_DELAY_MS = 180;
const NECK_WIDTH = 44;
const NECK_HEIGHT = 12;
const NECK_RADIUS = 10;
const NECK_PATH = `M0 0Q${NECK_RADIUS} 0 ${NECK_RADIUS} ${NECK_HEIGHT / 2}Q${NECK_RADIUS} ${NECK_HEIGHT} 0 ${NECK_HEIGHT}L${NECK_WIDTH} ${NECK_HEIGHT}Q${NECK_WIDTH - NECK_RADIUS} ${NECK_HEIGHT} ${NECK_WIDTH - NECK_RADIUS} ${NECK_HEIGHT / 2}Q${NECK_WIDTH - NECK_RADIUS} 0 ${NECK_WIDTH} 0Z`;
const SPRING = "ease-[cubic-bezier(0.34,1.4,0.64,1)]";

const DockDrop = <T extends string>({ action, center, revealed }: { action: DockAction<T>; center: number; revealed: boolean }) => (
  <>
    <svg
      aria-hidden
      width={NECK_WIDTH}
      height={NECK_HEIGHT}
      viewBox={`0 0 ${NECK_WIDTH} ${NECK_HEIGHT}`}
      className={cn("pointer-events-none absolute bottom-full origin-bottom fill-primary transition-transform duration-300", SPRING)}
      style={{
        left: center - NECK_WIDTH / 2,
        transform: `translateY(1px) scaleY(${revealed ? 1 : 0})`
      }}
    >
      <path d={NECK_PATH} />
    </svg>
    <div
      className={cn(
        "absolute bottom-full z-10 transition-[transform,opacity] duration-500",
        SPRING,
        revealed ? "opacity-100" : "pointer-events-none opacity-0"
      )}
      style={{
        left: center,
        paddingBottom: NECK_HEIGHT,
        transform: revealed ? "translate(-50%, 0) scale(1)" : "translate(-50%, 40px) scale(0.6)"
      }}
    >
      <button
        type="button"
        tabIndex={revealed ? 0 : -1}
        onClick={action.onClick}
        className="flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-label-md font-medium whitespace-nowrap text-on-primary transition-[filter] hover:brightness-[1.06] focus-visible:brightness-[1.06] active:brightness-95"
      >
        {action.icon}
        {action.label}
      </button>
    </div>
  </>
);

const ItemContent = <T extends string>({ item, active, showLabel, compact }: { item: DockItem<T>; active: boolean; showLabel: boolean; compact: boolean }) => (
  <>
    <span className="relative flex shrink-0">
      <span
        className={cn(
          "flex",
          Boolean(item.hoverIcon) && "transition-opacity duration-150 group-hover/dock-item:opacity-0 group-focus-visible/dock-item:opacity-0"
        )}
      >
        {item.art ? <DockArtRing art={item.art} /> : active ? item.activeIcon : item.icon}
      </span>
      {item.hoverIcon && (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-150 group-hover/dock-item:opacity-100 group-focus-visible/dock-item:opacity-100"
        >
          {item.hoverIcon}
        </span>
      )}
      {typeof item.badge === "number" && item.badge > 0 && (
        <span className="absolute -top-1.5 -right-2 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-tertiary-accent px-1 text-[9px] leading-none font-medium text-tertiary">
          {item.badge}
        </span>
      )}
    </span>
    {showLabel && <span className={compact ? "min-w-0 truncate" : "whitespace-nowrap"}>{item.label}</span>}
  </>
);

export const Dock = <T extends string>({ items, value, inline = false, onChange, label, layout, onLayoutChange, action }: DockProps<T>) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const { drag, preview, onPointerDown, consumeClick } = useDockDrag(layout, onLayoutChange, rowRef);
  const labels = items.map((item) => item.label).join("|");
  const byValue = new Map(items.map((item) => [item.value, item]));
  const groupCount = preview.length;
  const hideTimer = useRef<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const [center, setCenter] = useState(0);
  const [pointed, setPointed] = useState<T | null>(null);
  const revealed = Boolean(action) && hovered && !drag;

  useEffect(() => () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
  }, []);

  const show = () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    const row = rowRef.current;
    const anchor = action ? row?.querySelector<HTMLElement>(`[data-dock-tab="${action.anchor}"]`) : null;

    if (!row || !anchor) return;

    const rowRect = row.getBoundingClientRect();
    const anchorRect = anchor.getBoundingClientRect();
    setCenter(anchorRect.left + anchorRect.width / 2 - rowRect.left);
    setHovered(true);
  };

  const hide = () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setHovered(false), HIDE_DELAY_MS);
  };

  useLayoutEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;

    if (!row || !measure) return;

    const check = () => {
      const widths = Array.from(measure.querySelectorAll<HTMLElement>(":scope > span")).map((span) => span.offsetWidth + ITEM_CHROME);

      const chrome = GROUP_PADDING * groupCount + GROUP_GAP * (groupCount - 1) + ITEM_GAP * (items.length - groupCount);
      setCompact(widths.reduce((sum, width) => sum + width, 0) > row.clientWidth - chrome);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(row);
    return () => observer.disconnect();
  }, [labels, items.length, groupCount]);

  const draggedItem = drag ? byValue.get(drag.tab) : undefined;

  return (
    <>
      {!inline && <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-20 bg-gradient-to-t from-canvas via-canvas/85 to-transparent" />}
      <nav
        aria-label={label}
        className={cn("pointer-events-none flex justify-center", inline ? "relative w-full" : "fixed inset-x-0 bottom-0 z-40 px-2 pt-6 pb-3")}
      >
        <div ref={measureRef} aria-hidden className="invisible absolute flex whitespace-nowrap">
          {items.map((item) => (
            <span key={item.value} className="text-label-md font-medium">
              {item.label}
            </span>
          ))}
        </div>
        <LazyMotion features={domMax} strict>
          <MotionConfig reducedMotion="user">
            <LayoutGroup id={inline ? "dock-inline" : "dock"}>
              <div
                ref={rowRef}
                className={cn("pointer-events-auto relative flex w-full items-center justify-center", groupCount > 1 ? "max-w-[372px]" : "max-w-[340px]")}
                style={{ gap: GROUP_GAP }}
                onPointerEnter={action ? show : undefined}
                onPointerLeave={() => {
                  setPointed(null);
                  if (action) hide();
                }}
                onFocus={action ? show : undefined}
                onBlur={(event) => {
                  if (event.currentTarget.contains(event.relatedTarget)) return;

                  setPointed(null);
                  if (action) hide();
                }}
              >
                {action && <DockDrop action={action} center={center} revealed={revealed} />}
                {preview.map((group, groupIndex) => (
                  <m.div
                    key={groupIndex}
                    layout
                    transition={REFLOW}
                    data-dock-group={groupIndex}
                    data-cosmetic="dock"
                    className={cn(
                      "flex items-center rounded-xl border border-tertiary-edge bg-tertiary p-1",
                      pointed !== null && group.includes(pointed) && "z-10",
                      compact && value !== null && group.includes(value) ? "min-w-0" : "min-w-fit"
                    )}
                    style={{
                      gap: ITEM_GAP,
                      flexGrow: group.length > 1 ? group.length : 0,
                      flexShrink: 1,
                      flexBasis: "auto"
                    }}
                  >
                    {group.map((tab) => {
                      const item = byValue.get(tab);

                      if (!item) return null;

                      const active = item.value === value;
                      const showLabel = active || !compact;
                      const placeholder = drag?.tab === tab;
                      const button = (
                        <button
                          type="button"
                          aria-current={active ? "page" : undefined}
                          aria-label={item.label}
                          title={showLabel ? undefined : item.label}
                          onPointerDown={(event) => onPointerDown(event, item.value)}
                          onContextMenu={(event) => event.preventDefault()}
                          onClick={() => {
                            if (!consumeClick()) onChange(item.value);
                          }}
                          className={cn(
                            "group/dock-item relative isolate flex h-10 w-full min-w-0 touch-none items-center justify-center rounded-md text-label-md font-medium whitespace-nowrap transition-colors duration-300 ease-out-soft select-none",
                            compact ? (active ? "gap-1.5 px-2.5" : "px-0") : "gap-2 px-3.5",
                            active ? "bg-tertiary-line text-on-tertiary" : "text-on-tertiary-muted hover:text-on-tertiary",
                            placeholder && "invisible",
                            item.dimmed && "opacity-40"
                          )}
                        >
                          <AnimatePresence>
                            {pointed === item.value && !drag && (
                              <m.span
                                aria-hidden
                                layoutId="dock-pill"
                                className="absolute inset-0 -z-10 rounded-md bg-on-tertiary/10"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={GLIDE}
                              />
                            )}
                          </AnimatePresence>
                          <ItemContent item={item} active={active} showLabel={showLabel} compact={compact} />
                        </button>
                      );
                      return (
                        <m.div
                          key={item.value}
                          layoutId={inline ? undefined : `dock-${item.value}`}
                          layout="position"
                          transition={REFLOW}
                          data-dock-tab={item.value}
                          onPointerEnter={() => setPointed(item.value)}
                          onFocus={(event) => {
                            if (event.target.matches(":focus-visible")) setPointed(item.value);
                          }}
                          className={cn(
                            "relative min-w-0",
                            pointed === item.value && "z-10",
                            compact && active ? "flex-initial" : "flex-1",
                            placeholder && "rounded-md border border-dashed border-tertiary-line"
                          )}
                          style={compact && !active ? { minWidth: ICON_ITEM_WIDTH } : undefined}
                        >
                          {item.wrap ? <Fragment>{item.wrap(button)}</Fragment> : button}
                        </m.div>
                      );
                    })}
                  </m.div>
                ))}
              </div>
            </LayoutGroup>
          </MotionConfig>
        </LazyMotion>
        {drag &&
          draggedItem &&
          createPortal(
            <div
              aria-hidden
              className="pointer-events-none fixed z-40 flex scale-105 items-center justify-center gap-2 rounded-md border border-tertiary-edge bg-tertiary px-3.5 text-label-md font-medium text-on-tertiary ring-1 ring-tertiary-line"
              style={{
                left: Math.min(Math.max(0, drag.x - drag.grabOffset), window.innerWidth - drag.width),
                top: drag.top - LIFT_PX,
                width: drag.width,
                height: drag.height
              }}
            >
              <ItemContent item={draggedItem} active={draggedItem.value === value} showLabel={draggedItem.value === value || !compact} compact={compact} />
            </div>,
            document.body
          )}
      </nav>
    </>
  );
};