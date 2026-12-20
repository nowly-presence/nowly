import { useRef, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { RiAddLine, RiMoreLine } from "@remixicon/react";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Frame } from "@/ui/frame";
import { MenuButton, type MenuItem } from "@/ui/menu-button";

type ItemRowProps = Omit<HTMLAttributes<HTMLLIElement>, "title" | "onSelect"> & {
  title: string;
  description: string;
  menuLabel: string;
  menuItems: MenuItem[];
  onSelect: (value: string) => void;
  onOpen: () => void;
  leading?: ReactNode;
};

export const ItemRow = ({ title, description, menuLabel, menuItems, onSelect, onOpen, leading, children, className, onKeyDown, ...rest }: ItemRowProps) => {
  const menu = useRef<((x: number, y: number) => void) | null>(null);

  return (
    <li
      tabIndex={0}
      aria-label={title}
      {...rest}
      onContextMenu={(event) => {
        event.preventDefault();
        menu.current?.(event.clientX, event.clientY);
      }}
      onClick={(event) => {
        if (!(event.target instanceof Element) || !event.currentTarget.contains(event.target) || event.target.closest("button")) return;

        onOpen();
      }}
      onKeyDown={(event: KeyboardEvent<HTMLLIElement>) => {
        if (event.key === "Enter" && event.target === event.currentTarget) onOpen();
        else onKeyDown?.(event);
      }}
      className={cn(
        "relative flex items-center gap-2 py-1.5 pr-2 pl-3 outline-none select-none hover:bg-hover focus-visible:bg-hover",
        rest.draggable ? "cursor-grab pl-2" : "cursor-pointer",
        className
      )}
    >
      {children}
      {leading}
      <span className="flex min-w-0 flex-1 flex-col py-1">
        <span className="truncate text-label-lg font-medium">{title}</span>
        <span className="truncate text-label-md text-muted">{description}</span>
      </span>
      <MenuButton
        openAtRef={menu}
        label={menuLabel}
        items={menuItems}
        onSelect={onSelect}
        className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-press hover:text-ink"
      >
        <RiMoreLine className="size-4" />
      </MenuButton>
    </li>
  );
};

type ItemListProps = {
  title: string;
  addLabel: string;
  onAdd: () => void;
  addDisabled?: boolean;
  emptyTitle: string;
  emptyDescription: string;
  empty: boolean;
  footer?: ReactNode;
  emptyFooter?: ReactNode;
  children?: ReactNode;
};

export const ItemList = ({ title, addLabel, onAdd, addDisabled, emptyTitle, emptyDescription, empty, footer, emptyFooter, children }: ItemListProps) => {
  const add = (
    <Button size="sm" disabled={addDisabled} icon={<RiAddLine className="size-3.5" />} onClick={onAdd}>
      {addLabel}
    </Button>
  );

  if (empty) {
    return <Frame empty padded={false} title={emptyTitle} description={emptyDescription} action={add} footer={emptyFooter} footerPadded={false} />;
  }

  return (
    <Frame title={title} padded={false} action={add} footer={footer}>
      <ol className="divide-y divide-line">{children}</ol>
    </Frame>
  );
};