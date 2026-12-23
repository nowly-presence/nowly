import { cn } from "@nowly/ui/utils";
import type { ReactNode } from "react";

export const previewSurfaceClass = "overflow-hidden rounded-[18px] border border-border bg-card";

export const PreviewSurface = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn(previewSurfaceClass, className)}>{children}</div>
);