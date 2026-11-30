export type Vector = readonly [number, number, number];

type FaceName = "north" | "south" | "east" | "west" | "up" | "down";

type Uv = readonly [number, number, number, number];

type Cube = {
  name: string;
  from: Vector;
  to: Vector;
  faces: Record<FaceName, Uv>;
};

export type VoxelModel = {
  cubes: Cube[];
  textures: string[];
};

export type Pose = {
  lift?: number;
  advance?: number;
  swing?: number;
  nod?: number;
  wag?: number;
  pivot?: Vector;
};

export type View = {
  scale: number;
  yaw: number;
  pitch?: number;
  skin?: number;
  show?: (name: string) => boolean;
  pose?: (name: string) => Pose | null;
};

type ScreenPoint = {
  x: number;
  y: number;
  z: number;
};

type Face = {
  origin: ScreenPoint;
  right: ScreenPoint;
  down: ScreenPoint;
  uv: Uv;
  shade: number;
};

const PITCH = 0.26;
const FACES: readonly FaceName[] = ["north", "south", "east", "west", "up", "down"];
const LIGHT: Vector = [-0.35, 0.78, -0.52];
const SHADE_MAX = 0.44;
const SHADOW = [10, 12, 40] as const;
const EDGE = 0.002;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const vector = (value: unknown): Vector => {
  const [x, y, z] = Array.isArray(value) ? value.map(Number) : [0, 0, 0];
  return [x, y, z];
};

export const parseModel = (source: string): VoxelModel => {
  const data: unknown = JSON.parse(source);
  const elements = isRecord(data) && Array.isArray(data.elements) ? data.elements : [];
  const textures = isRecord(data) && Array.isArray(data.textures) ? data.textures : [];

  return {
    textures: textures.filter(isRecord).flatMap((texture) => (typeof texture.source === "string" ? [texture.source] : [])),
    cubes: elements.filter(isRecord).map((element) => {
      const faces = isRecord(element.faces) ? element.faces : {};
      const uv = (name: FaceName): Uv => {
        const face = faces[name];
        const [u1, v1, u2, v2] = isRecord(face) && Array.isArray(face.uv) ? face.uv.map(Number) : [0, 0, 0, 0];
        return [u1, v1, u2, v2];
      };

      return {
        name: String(element.name),
        from: vector(element.from),
        to: vector(element.to),
        faces: {
          north: uv("north"),
          south: uv("south"),
          east: uv("east"),
          west: uv("west"),
          up: uv("up"),
          down: uv("down")
        }
      };
    })
  };
};

const cornersOf = ({ from: [x1, y1, z1], to: [x2, y2, z2] }: Cube, face: FaceName): [Vector, Vector, Vector] => {
  if (face === "north") return [
    [x2, y2, z1],
    [x1, y2, z1],
    [x2, y1, z1]
  ];
  if (face === "south") return [
    [x1, y2, z2],
    [x2, y2, z2],
    [x1, y1, z2]
  ];
  if (face === "east") return [
    [x2, y2, z2],
    [x2, y2, z1],
    [x2, y1, z2]
  ];
  if (face === "west") return [
    [x1, y2, z1],
    [x1, y2, z2],
    [x1, y1, z1]
  ];
  if (face === "up") return [
    [x1, y2, z1],
    [x2, y2, z1],
    [x1, y2, z2]
  ];

  return [
    [x1, y1, z2],
    [x2, y1, z2],
    [x1, y1, z1]
  ];
};

const NORMALS: Record<FaceName, Vector> = {
  north: [0, 0, -1],
  south: [0, 0, 1],
  east: [1, 0, 0],
  west: [-1, 0, 0],
  up: [0, 1, 0],
  down: [0, -1, 0]
};

const turn = ([x, y, z]: Vector, yaw: number): Vector => [x * Math.cos(yaw) + z * Math.sin(yaw), y, z * Math.cos(yaw) - x * Math.sin(yaw)];

const tilt = ([x, y, z]: Vector, pitch: number): Vector => [x, y * Math.cos(pitch) + z * Math.sin(pitch), z * Math.cos(pitch) - y * Math.sin(pitch)];

const posed = (point: Vector, pose: Pose | null): Vector => {
  if (!pose) return point;

  const [px, py, pz] = pose.pivot ?? [0, 0, 0];
  let [x, y, z] = [point[0] - px, point[1] - py, point[2] - pz];

  if (pose.swing) [x, y] = [x * Math.cos(pose.swing) - y * Math.sin(pose.swing), x * Math.sin(pose.swing) + y * Math.cos(pose.swing)];
  if (pose.nod) [y, z] = [y * Math.cos(pose.nod) - z * Math.sin(pose.nod), y * Math.sin(pose.nod) + z * Math.cos(pose.nod)];
  if (pose.wag) [x, , z] = turn([x, y, z], pose.wag);

  return [x + px, y + py + (pose.lift ?? 0), z + pz - (pose.advance ?? 0)];
};

export const projectFaces = (model: VoxelModel, { scale, yaw, pitch = PITCH, show, pose }: View): Face[] =>
  model.cubes
    .filter((cube) => show?.(cube.name) ?? true)
    .flatMap((cube) => {
      const motion = pose?.(cube.name) ?? null;

      return FACES.flatMap((face) => {
        const normal = turn(NORMALS[face], yaw);

        if (tilt(normal, pitch)[2] >= -0.001) return [];

        const [origin, right, down] = cornersOf(cube, face).map((corner) => {
          const [x, y, z] = tilt(turn(posed(corner, motion), yaw), pitch);
          return {
            x: -x * scale,
            y: -y * scale,
            z
          };
        });

        const lit = Math.max(0, normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]);

        return [
          {
            origin,
            right,
            down,
            uv: cube.faces[face],
            shade: SHADE_MAX * (1 - lit)
          }
        ];
      });
    });

export const boundsOf = (faces: Face[]) => {
  const points = faces.flatMap(({ origin, right, down }) => [
    origin,
    right,
    down,
    {
      x: right.x + down.x - origin.x,
      y: right.y + down.y - origin.y
    }
  ]);
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);

  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys)
  };
};

const textures = new Map<string, ImageData>();
const loading = new Map<string, Promise<void>>();

const decode = async (source: string) => {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d");

  if (!ctx) return;

  ctx.drawImage(image, 0, 0);
  textures.set(source, ctx.getImageData(0, 0, canvas.width, canvas.height));
};

export const loadTextures = async (model: VoxelModel): Promise<void> => {
  await Promise.all(
    model.textures.map((source) => {
      const pending = loading.get(source) ?? decode(source);
      loading.set(source, pending);
      return pending;
    })
  );
};

const raster = (target: ImageData, depths: Float32Array, texture: ImageData, face: Face, left: number, top: number, pixel: number) => {
  const {
    origin,
    right,
    down,
    uv: [u1, v1, u2, v2],
    shade
  } = face;
  const ox = (origin.x - left) * pixel;
  const oy = (origin.y - top) * pixel;
  const ax = (right.x - origin.x) * pixel;
  const ay = (right.y - origin.y) * pixel;
  const bx = (down.x - origin.x) * pixel;
  const by = (down.y - origin.y) * pixel;
  const area = ax * by - ay * bx;

  if (Math.abs(area) < 0.001) return;

  const minX = Math.max(0, Math.floor(ox + Math.min(0, ax) + Math.min(0, bx)));
  const maxX = Math.min(target.width - 1, Math.ceil(ox + Math.max(0, ax) + Math.max(0, bx)));
  const minY = Math.max(0, Math.floor(oy + Math.min(0, ay) + Math.min(0, by)));
  const maxY = Math.min(target.height - 1, Math.ceil(oy + Math.max(0, ay) + Math.max(0, by)));

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = x + 0.5 - ox;
      const dy = y + 0.5 - oy;
      const along = (dx * by - dy * bx) / area;
      const across = (ax * dy - ay * dx) / area;

      if (along < -EDGE || along > 1 + EDGE || across < -EDGE || across > 1 + EDGE) continue;

      const index = y * target.width + x;
      const depth = origin.z + along * (right.z - origin.z) + across * (down.z - origin.z);

      if (depth >= depths[index]) continue;

      const u = Math.floor(u1 + Math.min(0.999, Math.max(0, along)) * (u2 - u1));
      const v = Math.floor(v1 + Math.min(0.999, Math.max(0, across)) * (v2 - v1));
      const texel = (v * texture.width + u) * 4;

      if (texture.data[texel + 3] === 0) continue;

      depths[index] = depth;

      for (let channel = 0; channel < 3; channel += 1) target.data[index * 4 + channel] = texture.data[texel + channel] * (1 - shade) + SHADOW[channel] * shade;

      target.data[index * 4 + 3] = 255;
    }
  }
};

let buffer: HTMLCanvasElement | null = null;

export const drawModel = (ctx: CanvasRenderingContext2D, model: VoxelModel, view: View): boolean => {
  const texture = textures.get(model.textures[view.skin ?? 0] ?? "");

  if (!texture) {
    void loadTextures(model);
    return false;
  }

  const faces = projectFaces(model, view);

  if (faces.length === 0) return true;

  const { a, b } = ctx.getTransform();
  const pixel = Math.hypot(a, b);
  const { left, top, width, height } = boundsOf(faces);
  buffer ??= document.createElement("canvas");
  buffer.width = Math.ceil(width * pixel) + 2;
  buffer.height = Math.ceil(height * pixel) + 2;
  const offscreen = buffer.getContext("2d");

  if (!offscreen) return false;

  const target = offscreen.createImageData(buffer.width, buffer.height);
  const depths = new Float32Array(buffer.width * buffer.height).fill(Infinity);

  for (const face of faces) raster(target, depths, texture, face, left, top, pixel);

  offscreen.putImageData(target, 0, 0);
  ctx.drawImage(buffer, left, top, buffer.width / pixel, buffer.height / pixel);
  return true;
};