import { useEffect, useRef } from "react";
import gift from "@/assets/models/gift.bbmodel?raw";
import { drawModel, loadTextures, parseModel, type VoxelModel } from "@/lib/scene/voxel";
import { cn } from "@/ui/cn";

let model: VoxelModel | null = null;

const giftModel = (): VoxelModel => (model ??= parseModel(gift));

const WIDTH = 24;
const HEIGHT = 30;
const VIEW = {
  yaw: 0.65,
  pitch: 0.45,
  scale: 1.4
};

export const GiftModel = ({ part, skin, className }: {
  part: "box" | "lid";
  skin: number;
  className?: string;
}) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    let alive = true;
    const draw = async () => {
      const model = giftModel();
      await loadTextures(model);
      const wide = Math.round(canvas.clientWidth * window.devicePixelRatio);

      if (!alive || wide === 0) return;

      const ratio = wide / WIDTH;
      canvas.width = wide;
      canvas.height = Math.round(HEIGHT * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, (WIDTH / 2) * ratio, (HEIGHT - 6) * ratio);
      drawModel(ctx, model, {
        ...VIEW,
        skin,
        show: (name) => (name === "box") === (part === "box")
      });
    };
    const observer = new ResizeObserver(() => void draw());
    observer.observe(canvas);

    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [part, skin]);

  return <canvas ref={ref} aria-hidden className={cn("aspect-[4/5] h-auto w-full", className)} />;
};