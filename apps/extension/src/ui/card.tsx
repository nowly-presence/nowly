import { cn } from "@/ui/cn";
import { type HTMLAttributes } from "react";

type GroupProps = HTMLAttributes<HTMLDivElement> & {
  hideSeparator?: boolean;
};

export const Card = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div data-cosmetic="card" className={cn("rounded-sm border border-line bg-surface", className)} {...props} />
);

export const Group = ({ className, hideSeparator = false, ...props }: GroupProps) => (
  <Card>
    <div className={cn("overflow-hidden rounded-[inherit]", hideSeparator ? "divide-y-0" : "divide-y divide-line", className)} {...props} />
  </Card>
);