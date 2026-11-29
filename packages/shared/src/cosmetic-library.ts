import type { CosmeticHook } from "./cosmetic-packages";

export type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};
export type Point = {
  x: number;
  y: number;
};
export type CosmeticEvent = "activity-start" | "switch" | "zone-click";

export type SceneSnapshot = {
  width: number;
  height: number;
  calm: number;
  cursor: Point | null;
  moved: {
    fromX: number;
    toX: number;
    y: number;
  } | null;
  taps: Point[];
  hooks: Partial<
    Record<
      CosmeticHook,
      {
        rect: Rect;
        radius: number;
      }[]
    >
  >;
  palette: Record<string, string>;
  equipped: string[];
  day: string;
  visits: number;
  language: string;
};

export type CosmeticFrame = SceneSnapshot & {
  time: number;
  delta: number;
};

export type CosmeticVector = readonly [number, number, number];

type CosmeticUv = readonly [number, number, number, number];

export type CosmeticModel = {
  cubes: {
    name: string;
    from: CosmeticVector;
    to: CosmeticVector;
    faces: Record<"north" | "south" | "east" | "west" | "up" | "down", CosmeticUv>;
  }[];
  textures: string[];
};

export type CosmeticPose = {
  lift?: number;
  advance?: number;
  swing?: number;
  nod?: number;
  wag?: number;
  pivot?: CosmeticVector;
};

export type CosmeticView = {
  scale: number;
  yaw: number;
  pitch?: number;
  skin?: number;
  show?: (name: string) => boolean;
  pose?: (name: string) => CosmeticPose | null;
};

export type CosmeticApi = {
  frame: (paint: (ctx: CanvasRenderingContext2D, scene: CosmeticFrame) => void) => void;
  on: (event: CosmeticEvent, react: (detail: { zone?: string; at?: Point; scene: CosmeticFrame | null }) => void) => void;
  zone: (id: string, rect: Rect, label: string) => void;
  model: (path: string) => CosmeticModel;
  draw: (ctx: CanvasRenderingContext2D, model: CosmeticModel, view: CosmeticView) => boolean;
  shared: Record<string, unknown>;
};