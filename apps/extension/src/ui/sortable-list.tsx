import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { RiDraggable } from "@remixicon/react";
import { cn } from "@/ui/cn";

type SortableListProps<T> = {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  onReorder: (items: T[]) => void;
  label: string;
  itemLabel: (item: T) => string;
  onActivate?: (item: T) => void;
  appearance?: "plain" | "block";
  rowClassName?: (item: T) => string;
  handleLabel?: string;
  onDragPoint?: (item: T, point: DragPoint | null) => void;
  onDropOutside?: (item: T, point: DragPoint) => boolean;
};

export type DragPoint = {
  x: number;
  y: number;
};

type DragState = {
  index: number;
  offset: number;
  over: number;
};

const TAP_TOLERANCE_PX = 4;
const INTERACTIVE = "button, a, input, select, textarea";

const move = <T,>(list: T[], from: number, to: number): T[] => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

export const SortableList = <
  T,
>({ items, getKey, renderItem, onReorder, label, itemLabel, onActivate, appearance = "plain", rowClassName, handleLabel, onDragPoint, onDropOutside }: SortableListProps<T>) => {
  const block = appearance === "block";
  const [drag, setDrag] = useState<DragState | null>(null);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const geometry = useRef<{
    startY: number;
    mids: number[];
    step: number;
  }>({
    startY: 0,
    mids: [],
    step: 0
  });
  const refocus = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!refocus.current) return;

    const index = items.findIndex((item) => getKey(item) === refocus.current);
    rows.current[index]?.focus();
    refocus.current = null;
  }, [items, getKey]);

  const onPointerDown = (event: PointerEvent<HTMLLIElement>, index: number) => {
    if (event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest(INTERACTIVE)) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const rects = rows.current.map((row) => row?.getBoundingClientRect());

    const current = rects[index];
    const neighbour = rects[index + 1] ?? rects[index - 1];
    const gap = current && neighbour ? Math.abs(neighbour.top - current.top) - current.height : 4;
    geometry.current = {
      startY: event.clientY,
      mids: rects.map((rect) => (rect ? rect.top + rect.height / 2 : 0)),
      step: (current?.height ?? 0) + Math.max(0, gap)
    };
    setDrag({
      index,
      offset: 0,
      over: index
    });
  };

  const onPointerMove = (event: PointerEvent<HTMLLIElement>) => {
    if (!drag) return;

    const offset = event.clientY - geometry.current.startY;
    const center = geometry.current.mids[drag.index] + offset;
    const over = geometry.current.mids.filter((mid, i) => i !== drag.index && mid < center).length;
    setDrag({ ...drag, offset, over });
    onDragPoint?.(items[drag.index], {
      x: event.clientX,
      y: event.clientY
    });
  };

  const endDrag = () => {
    if (drag) onDragPoint?.(items[drag.index], null);
    setDrag(null);
  };

  const onPointerUp = (event: PointerEvent<HTMLLIElement>) => {
    if (!drag) return;

    if (
      onDropOutside?.(items[drag.index], {
        x: event.clientX,
        y: event.clientY
      })
    ) {
      endDrag();
      return;
    }

    if (drag.over !== drag.index) onReorder(move(items, drag.index, drag.over));
    else if (Math.abs(drag.offset) < TAP_TOLERANCE_PX) onActivate?.(items[drag.index]);
    endDrag();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLLIElement>, index: number) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" && onActivate) {
      event.preventDefault();
      onActivate(items[index]);
      return;
    }

    const target = event.key === "ArrowUp" ? index - 1 : event.key === "ArrowDown" ? index + 1 : null;

    if (target === null) return;

    event.preventDefault();

    if (target < 0 || target >= items.length) return;

    refocus.current = getKey(items[index]);
    onReorder(move(items, index, target));
  };

  const shiftFor = (index: number): number => {
    if (!drag || index === drag.index) return 0;
    if (drag.index < drag.over && index > drag.index && index <= drag.over) return -geometry.current.step;
    if (drag.index > drag.over && index >= drag.over && index < drag.index) return geometry.current.step;

    return 0;
  };

  return (
    <ol aria-label={label} className="flex flex-col gap-1">
      {items.map((item, index) => {
        const dragging = drag?.index === index;
        return (
          <li
            key={getKey(item)}
            ref={(node) => {
              rows.current[index] = node;
            }}
            tabIndex={0}
            aria-roledescription="sortable"
            data-dragging={dragging ? "" : undefined}
            aria-label={`${index + 1}. ${itemLabel(item)}`}
            onPointerDown={(event) => onPointerDown(event, index)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={endDrag}
            onKeyDown={(event) => onKeyDown(event, index)}
            style={{
              transform: `translateY(${dragging ? drag.offset : shiftFor(index)}px)`,
              touchAction: "none"
            }}
            className={cn(
              "relative flex cursor-grab gap-2.5 select-none",
              block
                ? cn(
                    "items-start gap-2 rounded-lg py-2.5 pr-1.5 pl-1.5",
                    rowClassName?.(item),
                    dragging ? "z-10 cursor-grabbing ring-1 ring-primary" : "transition-transform duration-150 ease-out-soft"
                  )
                : cn(
                    "items-center rounded-sm border bg-canvas py-1.5 pr-2 pl-2",
                    dragging
                      ? "z-10 cursor-grabbing border-primary bg-surface"
                      : "border-line transition-transform duration-150 ease-out-soft hover:border-line-strong"
                  )
            )}
          >
            {block ? (
              <RiDraggable
                className={cn("mt-1.5 shrink-0", dragging ? "text-primary" : "text-muted")}
                role={handleLabel ? "img" : undefined}
                aria-label={handleLabel}
                aria-hidden={handleLabel ? undefined : true}
              />
            ) : (
              <span className="w-4 text-center text-label-sm text-muted tabular-nums">{index + 1}</span>
            )}
            {renderItem(item, index)}
            {!block && <RiDraggable className={cn("shrink-0", dragging ? "text-primary" : "text-muted")} aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
};