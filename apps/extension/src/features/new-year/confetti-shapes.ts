import { NOLO_EYE_WHITES, NOLO_GLINTS, NOLO_PUPILS, NOLO_VIEWBOX } from "@/components/shared/nolo-paths";

export type ConfettiTone = "primary" | "accent" | "light" | "dark" | "success" | "danger";

export type ShapePoint = {
  x: number;
  y: number;
  tone: ConfettiTone;
};

export type ShapeTargets = {
  nolo: ShapePoint[];
  nowly: ShapePoint[];
};

type HitTest = (x: number, y: number) => boolean;

type SampleOptions = {
  hit: HitTest;
  count: number;
  min: number;
  max: number;
  tone: ConfettiTone;
  random: () => number;
  normalize: (
    x: number,
    y: number
  ) => {
    x: number;
    y: number;
  };
};

const BODY_SHARE = 0.52;
const EYES_SHARE = 0.3;
const PUPILS_SHARE = 0.14;
const GLINTS_SHARE = 0.04;
const NOLO_CENTER = NOLO_VIEWBOX / 2;
const NOLO_SPAN = NOLO_VIEWBOX;
const NOWLY_VIEWBOX = 32;
const NOWLY_CENTER = NOWLY_VIEWBOX / 2;
const NOWLY_SPAN = 17.5;
const NOWLY_BOUNDS = {
  min: 4,
  max: 28
};
const SAMPLING_ATTEMPTS_PER_POINT = 80;

const NOWLY_ICON_PATHS = [
  "M15.1801 7.31802C15.566 7.25876 16.2595 7.3628 16.6236 7.47054C18.2634 7.95591 19.6073 9.13301 20.5669 10.5203C20.8183 10.8836 21.0292 11.167 21.2433 11.5623C21.7351 12.4705 22.0473 13.5302 21.7442 14.5523C21.419 15.6553 20.5647 16.2851 19.5573 16.7415C19.1917 16.9071 18.1123 17.25 17.9744 17.6598C17.9048 18.069 18.5089 17.9673 18.7078 17.9307C20.0544 17.6829 21.3722 16.0875 22.7684 16.337C23.9526 16.5486 24.4328 18.0381 24.1853 19.085C23.9122 20.2403 23.1756 21.1068 22.1939 21.7467C21.5928 22.1254 20.9158 22.3678 20.2108 22.4567C18.5658 22.6526 17.1619 22.0812 15.8856 21.0703C15.0478 20.4067 14.2971 19.4864 14.9103 18.3889C15.3173 17.6837 16.1794 17.1975 16.9383 16.9031C18.0462 16.4732 18.9804 15.6657 18.1589 14.4427C17.5904 13.6481 16.6103 13.4011 15.7167 13.1888C14.2785 12.8471 12.2877 12.3637 12.0838 10.6035C11.9998 9.87902 12.3183 9.10577 12.7769 8.55547C13.3826 7.82865 14.2425 7.40647 15.1801 7.31802Z",
  "M11.7768 12.4581C12.7838 12.4238 13.328 13.2323 13.5431 14.1142C13.9112 15.6234 13.2209 17.028 13.5499 18.5357C13.8146 19.7485 14.5368 20.5197 15.1662 21.5404C15.4102 21.9547 15.6154 22.5461 15.4563 23.0297C14.9659 24.5207 13.1294 24.3688 11.9587 24.0391C11.0866 23.7982 10.1628 23.3233 9.46676 22.7383C8.49645 21.9228 7.93131 21.0386 7.82614 19.7371C7.65368 17.6027 8.53767 15.2617 9.88428 13.6226C10.3474 13.059 11.0256 12.5162 11.7768 12.4581Z"
];

const createRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;

  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

const createHitTest = (paths: readonly string[]): HitTest => {
  const canvas = document.createElement("canvas");
  canvas.width = NOLO_VIEWBOX;
  canvas.height = NOLO_VIEWBOX;
  const context = canvas.getContext("2d");

  if (!context) return () => false;

  const parsed = paths.map((path) => new Path2D(path));
  return (x: number, y: number) => parsed.some((path) => context.isPointInPath(path, x, y));
};

const sampleInside = ({ hit, count, min, max, tone, random, normalize }: SampleOptions): ShapePoint[] => {
  const points: ShapePoint[] = [];
  const maxAttempts = count * SAMPLING_ATTEMPTS_PER_POINT;

  for (let attempt = 0; attempt < maxAttempts && points.length < count; attempt += 1) {
    const x = min + random() * (max - min);
    const y = min + random() * (max - min);

    if (!hit(x, y)) continue;

    const point = normalize(x, y);
    points.push({
      x: point.x,
      y: point.y,
      tone
    });
  }

  return points;
};

const toNoloPoint = (
  x: number,
  y: number
): {
  x: number;
  y: number;
} => ({
  x: (x - NOLO_CENTER) / NOLO_SPAN,
  y: (y - NOLO_CENTER) / NOLO_SPAN
});

const toNowlyPoint = (
  x: number,
  y: number
): {
  x: number;
  y: number;
} => ({
  x: (x - NOWLY_CENTER) / NOWLY_SPAN,
  y: (y - NOWLY_CENTER) / NOWLY_SPAN
});

const createNoloBody = (count: number, random: () => number): ShapePoint[] =>
  Array.from({ length: count }, () => {
    const angle = random() * Math.PI * 2;
    const ring = random() < 0.58;
    const radius = ring ? 0.41 + random() * 0.09 : Math.sqrt(random()) * 0.39;

    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      tone: "primary"
    };
  });

const createNoloPoints = (count: number, random: () => number): ShapePoint[] => {
  const eyesCount = Math.round(count * EYES_SHARE);
  const pupilsCount = Math.round(count * PUPILS_SHARE);
  const glintsCount = Math.round(count * GLINTS_SHARE);
  const bodyCount = Math.max(0, Math.round(count * BODY_SHARE));
  const min = 0;
  const max = NOLO_VIEWBOX;
  const normalize = toNoloPoint;
  const eyes = sampleInside({
    hit: createHitTest(NOLO_EYE_WHITES),
    count: eyesCount,
    min,
    max,
    tone: "light",
    random,
    normalize
  });
  const pupils = sampleInside({
    hit: createHitTest(NOLO_PUPILS),
    count: pupilsCount,
    min,
    max,
    tone: "dark",
    random,
    normalize
  });
  const glints = sampleInside({
    hit: createHitTest(NOLO_GLINTS),
    count: glintsCount,
    min,
    max,
    tone: "accent",
    random,
    normalize
  });
  const missing = count - eyes.length - pupils.length - glints.length;
  const body = createNoloBody(Math.max(bodyCount, missing), random);

  return [...body.slice(0, missing), ...eyes, ...pupils, ...glints];
};

const createNowlyPoints = (count: number, random: () => number): ShapePoint[] => {
  const sampled = sampleInside({
    hit: createHitTest(NOWLY_ICON_PATHS),
    count,
    min: NOWLY_BOUNDS.min,
    max: NOWLY_BOUNDS.max,
    tone: "accent",
    random,
    normalize: toNowlyPoint
  });

  if (sampled.length === count) return sampled;

  const fallback: ShapePoint[] =
    sampled.length > 0
      ? sampled
      : [
          {
            x: 0,
            y: 0,
            tone: "accent"
          }
        ];
  return Array.from({ length: count }, (_, index) => fallback[index % fallback.length]);
};

export const buildShapeTargets = (count: number): ShapeTargets => ({
  nolo: createNoloPoints(count, createRandom(20270101)),
  nowly: createNowlyPoints(count, createRandom(20270102))
});