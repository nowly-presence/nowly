import { drawModel, parseModel } from "@/lib/scene/voxel";
import { createRuntime } from "@/sandbox/runtime";
import type { HostMessage } from "@/shared/cosmetic-protocol";

const MAX_FRAME_S = 0.05;

const canvas = document.querySelector("canvas");
const ctx = canvas?.getContext("2d");

const send = (message: unknown) => window.parent.postMessage(message, "*");

const runtime = createRuntime({
  post: send,
  voxel: { parseModel, drawModel }
});
let last = performance.now();

window.addEventListener("message", (event: MessageEvent<HostMessage>) => {
  if (event.source === window.parent) runtime.receive(event.data);
});

const draw = (now: number) => {
  requestAnimationFrame(draw);

  if (!canvas || !ctx) return;

  const delta = Math.min(MAX_FRAME_S, Math.max(0, (now - last) / 1000));
  last = now;
  const ratio = window.devicePixelRatio;
  const width = Math.round(window.innerWidth * ratio);
  const height = Math.round(window.innerHeight * ratio);

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  runtime.paint(ctx, now / 1000, delta);
};

requestAnimationFrame(draw);
send({ type: "ready" });