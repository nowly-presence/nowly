import type { ConfettiTone, ShapePoint, ShapeTargets } from "@/features/new-year/confetti-shapes";

export type StageKey = "appear" | "nolo" | "explode" | "nowly";

export type Stage = {
  key: StageKey;
  duration: number;
};

export type ShapeParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  spin: number;
  width: number;
  height: number;
  phase: number;
  ambientTone: ConfettiTone;
  nolo: ShapePoint;
  nowly: ShapePoint;
};

export const STAGES = [
  {
    key: "appear",
    duration: 0.55
  },
  {
    key: "nolo",
    duration: 2.6
  },
  {
    key: "explode",
    duration: 0.9
  },
  {
    key: "appear",
    duration: 0.55
  },
  {
    key: "nowly",
    duration: 2.6
  },
  {
    key: "explode",
    duration: 0.9
  }
] as const satisfies readonly Stage[];

export const CYCLE_SECONDS = STAGES.reduce((total, stage) => total + stage.duration, 0);

const SHAPE_TONES: readonly ConfettiTone[] = ["primary", "accent", "light", "success", "danger"];
const SPRING = 70;
const SPRING_DRAG = 0.86;
const FREE_DRAG = 0.994;
const GRAVITY = 320;
const MIN_PIECE = 3.5;
const MAX_PIECE = 7;
const PIECE_HEIGHT_RATIO = 0.58;
const APPEAR_RADIUS = 12;
const MIN_APPEAR_SPEED = 150;
const MAX_APPEAR_SPEED = 340;
const MIN_EXPLODE_SPEED = 190;
const MAX_EXPLODE_SPEED = 500;
const EXPLODE_JITTER = 1.35;
const EXPLODE_LIFT = 140;

const randomRange = (min: number, max: number): number => min + Math.random() * (max - min);

const createPieceSize = (): {
  width: number;
  height: number;
} => {
  const width = randomRange(MIN_PIECE, MAX_PIECE);
  return {
    width,
    height: width * PIECE_HEIGHT_RATIO
  };
};

export const stageAt = (elapsed: number): {
  index: number;
  key: StageKey;
} => {
  const cycle = ((elapsed % CYCLE_SECONDS) + CYCLE_SECONDS) % CYCLE_SECONDS;
  let start = 0;

  for (const [index, stage] of STAGES.entries()) {
    const end = start + stage.duration;

    if (cycle < end || index === STAGES.length - 1) return {
      index,
      key: stage.key
    };

    start = end;
  }

  return {
    index: 0,
    key: STAGES[0].key
  };
};

export const createShapeParticles = (targets: ShapeTargets): ShapeParticle[] => {
  const count = Math.min(targets.nolo.length, targets.nowly.length);

  return Array.from({ length: count }, (_, index) => {
    const nolo = targets.nolo[index];
    const nowly = targets.nowly[index];
    const size = createPieceSize();

    return {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rotation: Math.random() * Math.PI * 2,
      spin: randomRange(-4, 4),
      width: size.width,
      height: size.height,
      phase: Math.random() * Math.PI * 2,
      ambientTone: SHAPE_TONES[index % SHAPE_TONES.length],
      nolo: nolo ?? {
        x: 0,
        y: 0,
        tone: "primary"
      },
      nowly: nowly ?? {
        x: 0,
        y: 0,
        tone: "accent"
      }
    };
  });
};

export const appearShapeParticles = (particles: ShapeParticle[], centerX: number, centerY: number): void => {
  for (const particle of particles) {
    const angle = Math.random() * Math.PI * 2;
    const speed = randomRange(MIN_APPEAR_SPEED, MAX_APPEAR_SPEED);
    particle.x = centerX + Math.cos(angle) * APPEAR_RADIUS;
    particle.y = centerY + Math.sin(angle) * APPEAR_RADIUS;
    particle.vx = Math.cos(angle) * speed;
    particle.vy = Math.sin(angle) * speed;
    particle.rotation = Math.random() * Math.PI * 2;
    particle.spin = randomRange(-6, 6);
  }
};

export const explodeShapeParticles = (particles: ShapeParticle[], centerX: number, centerY: number): void => {
  for (const particle of particles) {
    const outward = Math.atan2(particle.y - centerY, particle.x - centerX);
    const angle = outward + randomRange(-EXPLODE_JITTER, EXPLODE_JITTER);
    const speed = randomRange(MIN_EXPLODE_SPEED, MAX_EXPLODE_SPEED);
    particle.vx = Math.cos(angle) * speed;
    particle.vy = Math.sin(angle) * speed - EXPLODE_LIFT;
    particle.spin = randomRange(-7, 7);
  }
};

export const stepShapeParticles = (particles: ShapeParticle[], options: {
  dt: number;
  time: number;
  centerX: number;
  centerY: number;
  size: number;
  stage: StageKey;
}): void => {
  const { dt, time, centerX, centerY, size, stage } = options;
  const springDrag = Math.pow(SPRING_DRAG, dt * 60);
  const freeDrag = Math.pow(FREE_DRAG, dt * 60);
  const rotationPull = Math.min(1, dt * 5);
  const forming = stage === "nolo" || stage === "nowly";

  for (const particle of particles) {
    if (forming) {
      const target = stage === "nolo" ? particle.nolo : particle.nowly;
      const wobble = particle.phase + time * 2.2;
      const targetX = centerX + target.x * size + Math.sin(wobble) * 1.4;
      const targetY = centerY + target.y * size + Math.cos(wobble * 0.9) * 1.4;
      particle.vx += (targetX - particle.x) * SPRING * dt;
      particle.vy += (targetY - particle.y) * SPRING * dt;
      particle.vx *= springDrag;
      particle.vy *= springDrag;
      particle.rotation += (0 - particle.rotation) * rotationPull;
      particle.spin *= springDrag;
    } else {
      particle.vy += GRAVITY * dt;
      particle.vx *= freeDrag;
      particle.vy *= freeDrag;
      particle.rotation += particle.spin * dt;
    }

    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
  }
};