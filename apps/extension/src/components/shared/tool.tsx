import type { ReactNode } from "react";

export const Tool = ({ name, children }: { name: string; children: ReactNode }) => (
  <div data-tool={name} className="contents">
    {children}
  </div>
);