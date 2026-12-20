import type { ReactNode } from "react";
import { RiEditBoxFill, RiEditBoxLine, RiGiftFill, RiGiftLine, RiHome5Fill, RiHome5Line, RiNewspaperFill, RiNewspaperLine, RiPuzzle2Fill, RiPuzzle2Line, RiSettings4Fill, RiSettings4Line, RiStore2Fill, RiStore2Line, RiTShirtFill, RiTShirtLine } from "@remixicon/react";

const ICON_CLASS = "size-[18px]";

type DockTabIcons = {
  icon: ReactNode;
  activeIcon: ReactNode;
};

export const DOCK_TAB_ICONS = {
  activity: {
    icon: <RiHome5Line className={ICON_CLASS} />,
    activeIcon: <RiHome5Fill className={ICON_CLASS} />
  },
  creator: {
    icon: <RiPuzzle2Line className={ICON_CLASS} />,
    activeIcon: <RiPuzzle2Fill className={ICON_CLASS} />
  },
  store: {
    icon: <RiStore2Line className={ICON_CLASS} />,
    activeIcon: <RiStore2Fill className={ICON_CLASS} />
  },
  custom: {
    icon: <RiEditBoxLine className={ICON_CLASS} />,
    activeIcon: <RiEditBoxFill className={ICON_CLASS} />
  },
  announcements: {
    icon: <RiNewspaperLine className={ICON_CLASS} />,
    activeIcon: <RiNewspaperFill className={ICON_CLASS} />
  },
  settings: {
    icon: <RiSettings4Line className={ICON_CLASS} />,
    activeIcon: <RiSettings4Fill className={ICON_CLASS} />
  },
  calendar: {
    icon: <RiGiftLine className={ICON_CLASS} />,
    activeIcon: <RiGiftFill className={ICON_CLASS} />
  },
  locker: {
    icon: <RiTShirtLine className={ICON_CLASS} />,
    activeIcon: <RiTShirtFill className={ICON_CLASS} />
  }
} satisfies Record<string, DockTabIcons>;