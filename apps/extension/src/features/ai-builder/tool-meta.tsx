import type { ReactNode } from "react";
import { RiBracesLine, RiEditBoxLine, RiCursorLine, RiFileList3Line, RiFlashlightLine, RiPagesLine, RiPaletteLine } from "@remixicon/react";
import type { AiToolGroup } from "@/features/ai-builder/tools";

export const GROUP_ICONS: Record<AiToolGroup, ReactNode> = {
  presences: <RiFileList3Line className="size-4" />,
  activities: <RiEditBoxLine className="size-4" />,
  identity: <RiPaletteLine className="size-4" />,
  pages: <RiPagesLine className="size-4" />,
  variables: <RiBracesLine className="size-4" />,
  conditions: <RiFlashlightLine className="size-4" />,
  page: <RiCursorLine className="size-4" />
};