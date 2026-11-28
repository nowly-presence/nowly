import { useExtensionState } from "@/hooks/extension-state-provider";
import { cn } from "@/ui/cn";

const HALOS = [
  "-top-[110px] -right-[110px] size-[340px] [--strength:0.3]",
  "top-[47%] -left-40 size-[300px] [--strength:0.22] [animation-duration:19s]",
  "-right-[70px] -bottom-[90px] size-[260px] [--strength:0.18] [animation-duration:23s]"
] as const;

const RINGS = [
  {
    place: "-top-28 -right-32 size-80",
    orbit: "[animation-delay:-1s]"
  },
  {
    place: "-top-[170px] -right-[190px] size-[480px]",
    orbit: "[animation-delay:-6s] [animation-duration:15s]"
  },
  {
    place: "-bottom-24 -left-28 size-[304px]",
    orbit: "[animation-delay:-4s] [animation-duration:11s]"
  },
  {
    place: "-bottom-40 -left-[180px] size-[464px]",
    orbit: "[animation-delay:-11s] [animation-duration:18s]"
  }
] as const;

export const AppBackdrop = () => {
  const { state } = useExtensionState();

  if (!state.ready || state.settings.backgroundAnimation !== true) return null;

  return (
    <div aria-hidden className="app-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {HALOS.map((halo) => (
        <span key={halo} className={cn("backdrop-halo absolute rounded-full", halo)} />
      ))}
      {RINGS.map(({ place, orbit }) => (
        <span key={place}>
          <span className={cn("backdrop-ring absolute rounded-full", place)} />
          <span className={cn("backdrop-comet absolute rounded-full", place, orbit)} />
        </span>
      ))}
    </div>
  );
};