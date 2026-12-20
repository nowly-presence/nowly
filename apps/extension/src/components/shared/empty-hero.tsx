import type { ReactNode } from "react";

export const EmptyHero = ({ visual }: { visual: ReactNode }) => (
  <div aria-hidden className="flex h-44 items-center justify-center rounded-md bg-primary-soft">
    {visual}
  </div>
);