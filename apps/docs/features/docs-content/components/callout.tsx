import { RiAlertLine, RiErrorWarningLine, RiInformationLine } from "@nowly/ui/icons";
import type { FC, ReactNode } from "react";

type CalloutType = "info" | "warning" | "error";

type CalloutProps = {
  type?: CalloutType;
  children: ReactNode;
};

const icons: Record<CalloutType, ReactNode> = {
  info: <RiInformationLine size={18} className="text-accent" />,
  warning: <RiAlertLine size={18} className="text-warning" />,
  error: <RiErrorWarningLine size={18} className="text-destructive" />
};

const tones: Record<CalloutType, string> = {
  info: "bg-accent/[0.07] shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent)_25%,transparent)]",
  warning: "bg-warning/[0.07] shadow-[0_0_0_1px_color-mix(in_oklab,var(--warning)_28%,transparent)]",
  error: "bg-destructive/[0.07] shadow-[0_0_0_1px_color-mix(in_oklab,var(--destructive)_28%,transparent)]"
};

export const Callout: FC<CalloutProps> = ({ type = "info", children }) => {
  return (
    <div role="note" className={`my-6 flex gap-3 rounded-[16px] p-4 ${tones[type]}`}>
      <span className="mt-0.5 shrink-0">{icons[type]}</span>
      <div className="min-w-0 text-[0.95rem] leading-relaxed text-foreground/85 [&>p]:m-0 [&>p+p]:mt-3">{children}</div>
    </div>
  );
};