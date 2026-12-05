import type { CosmeticApi, CosmeticFrame, CosmeticModel } from "@nowly/shared/cosmetic-library";
import type { drawModel, parseModel } from "@/lib/scene/voxel";
import type { CosmeticZone, HostMessage, LoadedCosmetic, SandboxMessage, SceneSnapshot } from "@/shared/cosmetic-protocol";

export type VoxelLibrary = {
  parseModel: typeof parseModel;
  drawModel: typeof drawModel;
};

type Painter = Parameters<CosmeticApi["frame"]>[0];
type Listener = Parameters<CosmeticApi["on"]>[1];

type Running = {
  id: string;
  source: string;
  painters: Painter[];
  listeners: {
    event: string;
    react: Listener;
  }[];
};

const describe = (error: unknown): string => {
  try {
    return String(error).slice(0, 200);
  } catch {
    return "Unknown error";
  }
};

const sourceOf = ({ script, files }: LoadedCosmetic): string =>
  `${script}
${JSON.stringify(Object.entries(files).filter(([name]) => name !== "style.css"))}`;

const accumulate = (previous: SceneSnapshot | null, next: SceneSnapshot): SceneSnapshot => ({
  ...next,
  taps: [...(previous?.taps ?? []), ...next.taps],
  moved: previous?.moved && next.moved ? { ...next.moved, fromX: previous.moved.fromX } : (next.moved ?? previous?.moved ?? null)
});

export const createRuntime = ({ post, voxel }: {
  post: (message: SandboxMessage) => void;
  voxel: VoxelLibrary;
}) => {
  let running: Running[] = [];
  let scene: SceneSnapshot | null = null;
  let frame: CosmeticFrame | null = null;
  let zones: CosmeticZone[] = [];
  const shared: Record<string, unknown> = {};

  const drop = (id: string, error: unknown) => {
    running = running.filter((cosmetic) => cosmetic.id !== id);
    post({
      type: "error",
      cosmetic: id,
      message: describe(error)
    });
  };

  const guard = (id: string, run: () => void) => {
    try {
      run();
    } catch (error) {
      drop(id, error);
    }
  };

  const load = (cosmetics: LoadedCosmetic[]) => {
    const sources = new Map(
      cosmetics.map((cosmetic) => [
        cosmetic.id,
        sourceOf(cosmetic)
      ])
    );
    running = running.filter(({ id, source }) => sources.get(id) === source);
    const started = new Set(running.map(({ id }) => id));

    for (const { id, script, files } of [...cosmetics].filter((cosmetic) => !started.has(cosmetic.id)).sort((a, b) => a.order - b.order)) {
      const cosmetic: Running = {
        id,
        source: sources.get(id) ?? "",
        painters: [],
        listeners: []
      };
      const models = new Map<string, CosmeticModel>();
      const api: CosmeticApi = {
        frame: (paint) => cosmetic.painters.push(paint),
        on: (event, react) => cosmetic.listeners.push({ event, react }),
        zone: (zone, rect, label) =>
          zones.push({
            cosmetic: id,
            id: String(zone),
            rect: {
              x: Number(rect.x),
              y: Number(rect.y),
              width: Number(rect.width),
              height: Number(rect.height)
            },
            label: String(label)
          }),
        model: (path) => {
          const known = models.get(path);

          if (known) return known;

          const source = files[path];

          if (source === undefined) throw new Error(`Missing file ${path}`);

          const model = voxel.parseModel(source);
          models.set(path, model);
          return model;
        },
        draw: voxel.drawModel,
        shared
      };
      running.push(cosmetic);
      guard(id, () => void new Function("cosmetic", script)(api));
    }

    const order = new Map(cosmetics.map((cosmetic) => [cosmetic.id, cosmetic.order]));
    running.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  };

  return {
    receive: (message: HostMessage) => {
      if (message.type === "load") load(message.cosmetics);

      if (message.type === "frame") scene = accumulate(scene, message.scene);

      if (message.type !== "event") return;

      for (const cosmetic of running) {
        if (message.cosmetic && message.cosmetic !== cosmetic.id) continue;

        for (const { event, react } of cosmetic.listeners)
          if (event === message.name) guard(cosmetic.id, () =>
            react({
              zone: message.zone,
              at: message.at,
              scene: frame
            })
          );
      }
    },
    paint: (ctx: CanvasRenderingContext2D, time: number, delta: number) => {
      if (!scene) return;

      const current: CosmeticFrame = { ...scene, time, delta };
      frame = current;
      scene = {
        ...scene,
        taps: [],
        moved: null
      };
      zones = [];

      for (const cosmetic of running)
        guard(cosmetic.id, () => {
          for (const paint of cosmetic.painters) {
            ctx.save();

            try {
              paint(ctx, current);
            } finally {
              ctx.restore();
            }
          }
        });

      post({
        type: "zones",
        zones
      });
    }
  };
};