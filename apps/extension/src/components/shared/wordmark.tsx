import { useState } from "react";
import { brandLockup, IS_CANARY } from "@/shared/brand";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { cn } from "@/ui/cn";

export const Wordmark = ({ theme, className }: {
  theme: "light" | "dark";
  className?: string;
}) => {
  const { state } = useExtensionState();
  const [failed, setFailed] = useState(false);
  const showCanaryBrand = IS_CANARY && !(state.settings.developerMode && state.settings.canaryShowStableBrand);
  const variant = showCanaryBrand ? "canary" : theme === "dark" ? "white" : "dark";

  if (failed) {
    return (
      <span data-cosmetic="logo" className={cn("inline-flex items-center gap-1.5 text-[19px] leading-none font-medium tracking-[-0.4px] text-ink", className)}>
        <span className="size-2 rounded-full bg-primary" aria-hidden />
        nowly
      </span>
    );
  }

  return (
    <img
      data-cosmetic="logo"
      src={brandLockup(variant)}
      alt="Nowly"
      className={cn("h-10 w-auto min-w-0 select-none", className)}
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
};