import { useEffect, useRef } from "react";
import { buildShapeTargets, type ConfettiTone } from "@/features/new-year/confetti-shapes";
import { appearShapeParticles, createShapeParticles, explodeShapeParticles, stageAt, stepShapeParticles, type ShapeParticle } from "@/features/new-year/confetti-particles";
import { createFireworks, drawFireworks, launchVolley, stepFireworks } from "@/features/new-year/fireworks";

const TONE_VARIABLES: Record<ConfettiTone, string> = {
  primary: "--primary",
  accent: "--tertiary-accent",
  light: "--on-tertiary",
  dark: "--tertiary",
  success: "--success",
  danger: "--error"
};

const SHAPE_COUNT = 340;
const EXPLOSION_VOLLEY = 1;
const MAX_DPR = 2;
const SHAPE_CENTER_Y = 78;
const SHAPE_MAX_SIZE = 150;
const SHAPE_WIDTH_SHARE = 0.42;
const STATIC_PIECE_WIDTH = 5;
const STATIC_PIECE_HEIGHT = 3;

const readPalette = (): Record<ConfettiTone, string> => {
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string): string => styles.getPropertyValue(name).trim() || styles.color;

  return {
    primary: token(TONE_VARIABLES.primary),
    accent: token(TONE_VARIABLES.accent),
    light: token(TONE_VARIABLES.light),
    dark: token(TONE_VARIABLES.dark),
    success: token(TONE_VARIABLES.success),
    danger: token(TONE_VARIABLES.danger)
  };
};

const drawPiece = (context: CanvasRenderingContext2D, x: number, y: number, rotation: number, width: number, height: number, color: string): void => {
  context.save();
  context.translate(x, y);
  context.rotate(rotation);
  context.fillStyle = color;
  context.beginPath();
  context.roundRect(-width / 2, -height / 2, width, height, 1.5);
  context.fill();
  context.restore();
};

const drawShapeParticle = (context: CanvasRenderingContext2D, particle: ShapeParticle, color: string, glowing: boolean): void => {
  if (glowing) {
    context.globalAlpha = 0.12;
    context.fillStyle = color;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.width * 1.6, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  drawPiece(context, particle.x, particle.y, particle.rotation, particle.width, particle.height, color);
};

const drawStaticShape = (context: CanvasRenderingContext2D, particles: ShapeParticle[], palette: Record<
  ConfettiTone,
  string
>, centerX: number, centerY: number, size: number): void => {
  for (const particle of particles) {
    drawPiece(
      context,
      centerX + particle.nolo.x * size,
      centerY + particle.nolo.y * size,
      0,
      STATIC_PIECE_WIDTH,
      STATIC_PIECE_HEIGHT,
      palette[particle.nolo.tone]
    );
  }
};

export const NewYearConfetti = ({ className }: {
  className?: string;
}) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;

    if (!canvas) return;

    const context = canvas.getContext("2d");

    if (!context) return;

    const palette = readPalette();
    const targets = buildShapeTargets(SHAPE_COUNT);
    const shapeParticles = createShapeParticles(targets);
    const fireworks = createFireworks();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 1;
    let height = 1;

    const resize = (): void => {
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width || window.innerWidth);
      height = Math.max(1, rect.height || window.innerHeight);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const shapeSize = (): number => Math.min(width * SHAPE_WIDTH_SHARE, SHAPE_MAX_SIZE);
    resize();

    if (reduced) {
      const render = (): void => {
        resize();
        context.clearRect(0, 0, width, height);
        drawStaticShape(context, shapeParticles, palette, width / 2, SHAPE_CENTER_Y, shapeSize());
      };
      render();
      const observer = new ResizeObserver(render);
      observer.observe(canvas);
      return () => observer.disconnect();
    }

    let frameId = 0;
    let start = 0;
    let previous = 0;
    let stageIndex = -1;

    const frame = (now: number): void => {
      if (start === 0) {
        start = now;
        previous = now;
      }

      const dt = Math.min(0.032, (now - previous) / 1000 || 0.016);
      previous = now;
      const time = (now - start) / 1000;
      const stage = stageAt(time);
      const centerX = width / 2;
      const centerY = SHAPE_CENTER_Y;
      const size = shapeSize();

      if (stage.index !== stageIndex) {
        if (stage.key === "appear") appearShapeParticles(shapeParticles, centerX, centerY);

        if (stage.key === "explode") {
          explodeShapeParticles(shapeParticles, centerX, centerY);
          launchVolley(fireworks, width, height, EXPLOSION_VOLLEY);
        }

        stageIndex = stage.index;
      }

      stepFireworks(fireworks, { dt, time, width, height });
      stepShapeParticles(shapeParticles, {
        dt,
        time,
        centerX,
        centerY,
        size,
        stage: stage.key
      });

      context.clearRect(0, 0, width, height);
      drawFireworks(context, fireworks, palette, time);

      const forming = stage.key === "nolo" || stage.key === "nowly";

      context.save();
      context.globalCompositeOperation = forming ? "source-over" : "lighter";

      for (const particle of shapeParticles) {
        const target = forming ? (stage.key === "nolo" ? particle.nolo : particle.nowly) : null;
        drawShapeParticle(context, particle, palette[target ? target.tone : particle.ambientTone], !forming);
      }

      context.restore();

      frameId = requestAnimationFrame(frame);
    };

    frameId = requestAnimationFrame(frame);
    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={className} />;
};