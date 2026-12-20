import type { ReactNode } from "react";

export const EmptyOverlay = ({ children }: { children: ReactNode }) => (
  <p className="absolute inset-0 flex items-center justify-center bg-surface/70 px-4 text-center text-body-sm text-muted backdrop-blur-[3px]">{children}</p>
);