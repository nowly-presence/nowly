import type { ReactNode } from "react";
import { Card } from "@/ui/card";

export const IntroCard = ({ icon, title, description, children }: { icon: ReactNode; title: string; description: string; children: ReactNode }) => (
  <Card className="flex flex-col gap-5 p-5">
    <span className="flex size-11 items-center justify-center rounded-md bg-primary-soft text-primary">{icon}</span>
    <div className="flex flex-col gap-1.5">
      <h2 className="text-headline-sm font-medium tracking-[-0.3px] text-balance">{title}</h2>
      <p className="text-body-sm text-muted">{description}</p>
    </div>
    {children}
  </Card>
);