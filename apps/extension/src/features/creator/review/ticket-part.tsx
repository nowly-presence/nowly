import type { ReactNode } from "react";

export const TicketPart = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className="relative">
    <span aria-hidden className="pointer-events-none absolute inset-x-3 top-0 border-t border-dashed border-line-strong" />
    <span aria-hidden className="pointer-events-none absolute -left-1.5 -top-1.5 size-3 rounded-full bg-canvas" />
    <span aria-hidden className="pointer-events-none absolute -right-1.5 -top-1.5 size-3 rounded-full bg-canvas" />
    <div className={className}>{children}</div>
  </div>
);