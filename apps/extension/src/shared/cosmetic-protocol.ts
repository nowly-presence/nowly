import { z } from "zod";
import type { CosmeticEvent, Point, Rect, SceneSnapshot } from "@nowly/shared/cosmetic-library";

export type { CosmeticEvent, Point, Rect, SceneSnapshot };

export type LoadedCosmetic = {
  id: string;
  order: number;
  script: string;
  files: Record<string, string>;
};

export type HostMessage = {
  type: "load";
  cosmetics: LoadedCosmetic[];
} | {
  type: "frame";
  scene: SceneSnapshot;
} | {
  type: "event";
  name: CosmeticEvent;
  cosmetic?: string;
  zone?: string;
  at?: Point;
};

export const MAX_ZONES = 8;
export const MAX_ZONE_SIZE = 160;
export const MAX_ZONE_LABEL = 80;
export const MAX_ZONE_AREA = 160 * 160 * 2;

const side = z.number().positive().max(MAX_ZONE_SIZE);
const zoneSchema = z.object({
  cosmetic: z.string().min(1),
  id: z.string().min(1),
  label: z.string().min(1).max(MAX_ZONE_LABEL),
  rect: z.object({
    x: z.number(),
    y: z.number(),
    width: side,
    height: side
  })
});
const messageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready") }),
  z.object({
    type: z.literal("zones"),
    zones: z.array(z.unknown())
  }),
  z.object({
    type: z.literal("error"),
    cosmetic: z.string(),
    message: z.string()
  })
]);

export type CosmeticZone = z.infer<typeof zoneSchema>;

export type SandboxMessage = {
  type: "ready";
} | {
  type: "zones";
  zones: CosmeticZone[];
} | {
  type: "error";
  cosmetic: string;
  message: string;
};

const validZones = (zones: unknown[]): CosmeticZone[] => {
  const kept: CosmeticZone[] = [];
  const seen = new Set<string>();
  let area = 0;

  for (const zone of zones) {
    const parsed = zoneSchema.safeParse(zone);

    if (!parsed.success || kept.length >= MAX_ZONES) continue;

    const key = `${parsed.data.cosmetic}:${parsed.data.id}`;
    const size = parsed.data.rect.width * parsed.data.rect.height;

    if (seen.has(key) || area + size > MAX_ZONE_AREA) continue;

    seen.add(key);
    area += size;
    kept.push(parsed.data);
  }

  return kept;
};

export const parseSandboxMessage = (data: unknown): SandboxMessage | null => {
  const parsed = messageSchema.safeParse(data);

  if (!parsed.success) return null;

  return parsed.data.type === "zones" ? { type: "zones", zones: validZones(parsed.data.zones) } : parsed.data;
};