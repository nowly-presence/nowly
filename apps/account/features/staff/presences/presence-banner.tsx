"use client";

import { presenceLogoUrl, presenceThumbnailUrl } from "@/lib/api-base";
import { cn } from "@nowly/ui/utils";
import { useState } from "react";

export const PresenceBanner = ({ slug, thumbnail, logo, compact = false }: {
  slug: string;
  thumbnail?: string | null;
  logo?: string | null;
  compact?: boolean;
}) => {
  const [bannerFailed, setBannerFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const bannerSrc = thumbnail || presenceThumbnailUrl(slug);
  const logoSrc = logo || presenceLogoUrl(slug);

  if (compact) {
    return (
      <span className="relative block size-14 shrink-0 overflow-hidden rounded-[10px] bg-foreground/8 ring-1 ring-foreground/10">
        {bannerFailed ? null : <img src={bannerSrc} alt="" className="size-full object-cover" onError={() => setBannerFailed(true)} />}
        <span className="absolute bottom-1 left-1 flex size-6 items-center justify-center overflow-hidden rounded-[6px] bg-background ring-1 ring-background">
          {logoFailed ? null : <img src={logoSrc} alt="" className="size-full object-cover" onError={() => setLogoFailed(true)} />}
        </span>
      </span>
    );
  }

  return (
    <span className={cn("relative block h-9 bg-foreground/8")}>
      {bannerFailed ? null : <img src={bannerSrc} alt="" className="size-full object-cover" onError={() => setBannerFailed(true)} />}
      <span className="absolute bottom-0 left-3 flex size-8 translate-y-1/2 items-center justify-center overflow-hidden rounded-[8px] bg-background ring-2 ring-background">
        {logoFailed ? null : <img src={logoSrc} alt="" className="size-full object-cover" onError={() => setLogoFailed(true)} />}
      </span>
    </span>
  );
};