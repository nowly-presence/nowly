import { useEffect, useMemo, useState } from "react";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { CosmeticStyles } from "@/features/cosmetic-stage/cosmetic-styles";
import { StageFrame } from "@/features/cosmetic-stage/stage-frame";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useSeason } from "@/hooks/season-provider";
import { isCrashing, PACKAGE_STARTS_KEY, readStarts, type PackageStarts } from "@/lib/cosmetics/crash-guard";
import { localDay } from "@nowly/shared/cosmetic-offers";

const LAYERS = ["back", "front"] as const;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const SCRIPTS_ALLOWED = import.meta.env.BROWSER !== "firefox";

const useReducedMotion = () => {
  const [still, setStill] = useState(() => window.matchMedia(REDUCED_MOTION).matches);

  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION);
    const onChange = () => setStill(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return still;
};

const useStarts = () => {
  const [starts, setStarts] = useState<PackageStarts | null>(null);

  useEffect(() => {
    void chrome.storage.local.get(PACKAGE_STARTS_KEY).then((stored) => setStarts(readStarts(stored[PACKAGE_STARTS_KEY])));
  }, []);

  return starts;
};

export const CosmeticStage = ({ packages }: {
  packages: CosmeticPackage[];
}) => {
  const { today } = useSeason();
  const { visits } = useCosmetics();
  const still = useReducedMotion();
  const starts = useStarts();
  const layers = useMemo(() =>
    LAYERS.map((layer) => ({
      layer,
      scripted: packages.filter(
        (pack) => pack.manifest.layer === layer && pack.files["script.js"] !== undefined && starts !== null && !isCrashing(starts, pack)
      )
    })), [packages, starts]);
  const equipped = useMemo(() => packages.map(({ manifest }) => manifest.id), [packages]);
  const day = localDay(today);

  return (
    <>
      <CosmeticStyles packages={packages} />
      {SCRIPTS_ALLOWED &&
        !still &&
        layers.map(({ layer, scripted }) =>
          scripted.length === 0 ? null : (
            <StageFrame
              key={`${layer}:${scripted.map(({ manifest }) => manifest.id).join()}`}
              layer={layer}
              packages={scripted}
              day={day}
              visits={visits.length}
              equipped={equipped}
            />
          )
        )}
    </>
  );
};