import { describe, expect, it } from "vitest";
import { createRuntime } from "@/sandbox/runtime";
import type { SandboxMessage, SceneSnapshot } from "@/shared/cosmetic-protocol";

const scene: SceneSnapshot = {
  width: 400,
  height: 700,
  calm: 0,
  cursor: null,
  moved: null,
  taps: [],
  hooks: {},
  palette: {},
  equipped: [],
  day: "2026-12-01",
  visits: 1,
  language: "en"
};

const setup = (scripts: Record<string, [number, string]>) => {
  const posted: SandboxMessage[] = [];
  const painted: string[] = [];
  const ctx = {
    fillText: (text: string) => painted.push(text),
    save: () => undefined,
    restore: () => undefined
  } as unknown as CanvasRenderingContext2D;
  const runtime = createRuntime({
    post: (message) => posted.push(message),
    voxel: {
      parseModel: () => ({}) as never,
      drawModel: () => true
    }
  });
  runtime.receive({
    type: "load",
    cosmetics: Object.entries(scripts).map(([id, [order, script]]) => ({
      id,
      order,
      script,
      files: {}
    }))
  });
  runtime.receive({
    type: "frame",
    scene
  });
  return { runtime, posted, painted, ctx };
};

const says = (text: string) => `cosmetic.frame((ctx) => ctx.fillText("${text}", 0, 0));`;

describe("cosmetic runtime", () => {
  it("paints by order", () => {
    const { runtime, painted, ctx } = setup({
      late: [
        900,
        says("late")
      ],
      early: [
        100,
        says("early")
      ]
    });
    runtime.paint(ctx, 1, 0.016);
    expect(painted).toEqual(["early", "late"]);
  });

  it("keeps the state of unchanged cosmetics when the set changes", () => {
    const counter = "let count = 0; cosmetic.frame((ctx) => ctx.fillText(String(++count), 0, 0));";
    const { runtime, painted, ctx } = setup({
      counter: [100, counter]
    });
    runtime.paint(ctx, 1, 0.016);
    runtime.receive({
      type: "load",
      cosmetics: [
        {
          id: "counter",
          order: 100,
          script: counter,
          files: {}
        },
        {
          id: "other",
          order: 200,
          script: says("other"),
          files: {}
        }
      ]
    });
    runtime.paint(ctx, 2, 0.016);
    expect(painted).toEqual(["1", "2", "other"]);
  });

  it("removes a failing cosmetic and keeps the others", () => {
    const { runtime, painted, posted, ctx } = setup({
      broken: [1, 'cosmetic.frame(() => { throw new Error("boom"); });'],
      broken2: [2, "nope("],
      fine: [
        3,
        says("fine")
      ]
    });
    runtime.paint(ctx, 1, 0.016);
    runtime.paint(ctx, 2, 0.016);
    expect(painted).toEqual(["fine", "fine"]);
    expect(posted.filter((message) => message.type === "error").map((message) => message.type === "error" && message.cosmetic)).toEqual(["broken2", "broken"]);
  });

  it("hands each tap and pointer move to the painters exactly once", () => {
    const { runtime, painted, ctx } = setup({
      a: [1, "cosmetic.frame((ctx, now) => ctx.fillText(`${now.taps.length}:${now.moved?.fromX}-${now.moved?.toX}`, 0, 0));"]
    });
    runtime.receive({
      type: "frame",
      scene: {
        ...scene,
        taps: [
          {
            x: 1,
            y: 1
          }
        ],
        moved: {
          fromX: 1,
          toX: 2,
          y: 0
        }
      }
    });
    runtime.receive({
      type: "frame",
      scene: {
        ...scene,
        taps: [
          {
            x: 2,
            y: 2
          }
        ],
        moved: {
          fromX: 2,
          toX: 9,
          y: 0
        }
      }
    });
    runtime.paint(ctx, 1, 0.016);
    runtime.paint(ctx, 2, 0.016);
    expect(painted).toEqual(["2:1-9", "0:undefined-undefined"]);
  });

  it("posts zones as plain values and survives hostile errors", () => {
    const { runtime, posted, ctx } = setup({
      odd: [1, 'cosmetic.frame(() => cosmetic.zone("z", { x: 1, y: 2, width: 3, height: 4, extra: () => 1 }, "L"));'],
      liar: [2, 'cosmetic.frame(() => { throw { toString: () => { throw new Error("no"); } }; });']
    });
    runtime.paint(ctx, 1, 0.016);
    expect(posted.find((message) => message.type === "error")).toEqual({
      type: "error",
      cosmetic: "liar",
      message: "Unknown error"
    });
    const zones = [...posted].reverse().find((message) => message.type === "zones");
    expect(zones && structuredClone(zones)).toEqual({
      type: "zones",
      zones: [
        {
          cosmetic: "odd",
          id: "z",
          label: "L",
          rect: {
            x: 1,
            y: 2,
            width: 3,
            height: 4
          }
        }
      ]
    });
  });

  it("reports zones per frame and routes a click to its owner only", () => {
    const script = (text: string) =>
      `cosmetic.frame((ctx) => cosmetic.zone("body", { x: 0, y: 0, width: 10, height: 10 }, "${text}")); cosmetic.on("zone-click", () => cosmetic.shared["${text}"] = true); cosmetic.frame((ctx) => { if (cosmetic.shared["${text}"]) ctx.fillText("${text}", 0, 0); });`;
    const { runtime, painted, posted, ctx } = setup({
      a: [
        1,
        script("a")
      ],
      b: [
        2,
        script("b")
      ]
    });
    runtime.paint(ctx, 1, 0.016);
    expect(posted.at(-1)).toMatchObject({
      type: "zones",
      zones: [
        {
          cosmetic: "a",
          id: "body"
        },
        {
          cosmetic: "b",
          id: "body"
        }
      ]
    });
    runtime.receive({
      type: "event",
      name: "zone-click",
      cosmetic: "b",
      zone: "body"
    });
    runtime.paint(ctx, 2, 0.016);
    expect(painted).toEqual(["b"]);
  });
});