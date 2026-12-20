import { useNow } from "@/hooks/use-now";
import { toMs } from "@/lib/format";

export type DockArt = {
  src: string;
  start?: number;
  end?: number;
};

export const DockArtRing = ({ art }: {
  art: DockArt;
}) => {
  const start = toMs(art.start);
  const end = toMs(art.end);
  const timed = start !== undefined && end !== undefined && end > start;
  const now = useNow(1000, timed);
  const progress = timed ? Math.min(1, Math.max(0, (now - start) / (end - start))) : 1;

  return (
    <span
      aria-hidden
      className="-my-[3px] -ml-[3px] size-6 rounded-full p-0.5"
      style={{ background: `conic-gradient(var(--tertiary-accent) ${progress * 360}deg, var(--tertiary-line) 0)` }}
    >
      <img src={art.src} alt="" className="size-full rounded-full border border-tertiary bg-tertiary object-cover" />
    </span>
  );
};