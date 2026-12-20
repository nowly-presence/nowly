import { PresenceIcon } from "@/components/shared/presence-icon";
import type { RecapService } from "@/shared/recap";
import { cn } from "@/ui/cn";

export const ServiceTile = ({ slug, name, color, size, className }: RecapService & {
  color?: string;
  size: number;
  className?: string;
}) => (
  <span
    className={cn("flex shrink-0 items-center justify-center bg-(--recap-tile)", className)}
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.23
    }}
  >
    <PresenceIcon
      slug={slug}
      name={name}
      color={color}
      asset="icon"
      size={Math.round(size * 0.62)}
      rounded="rounded-none"
      className="bg-transparent! object-contain!"
    />
  </span>
);

export const ServiceRanking = ({ services }: {
  services: (RecapService & {
    color: string;
    time: string;
    share: number;
  })[];
}) => (
  <ul className="mt-6 flex flex-col gap-2.5">
    {services.map((service) => (
      <li key={service.slug} className="flex items-center gap-4 rounded-[20px] bg-(--recap-card) py-2.5 pr-4 pl-2.5">
        <ServiceTile slug={service.slug} name={service.name} color={service.color} size={56} />
        <span className="min-w-0 flex-1">
          <span className="flex justify-between gap-3 text-[18px]">
            <span className="truncate">{service.name}</span>
            <span className="font-bold tabular-nums">{service.time}</span>
          </span>
          <span className="mt-2 block h-2 rounded-full bg-(--recap-tile)">
            <span
              className="block h-full rounded-full"
              style={{
                width: `${service.share * 100}%`,
                backgroundColor: service.color
              }}
            />
          </span>
        </span>
      </li>
    ))}
  </ul>
);