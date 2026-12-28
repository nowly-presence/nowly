import type { ConfettiTone } from "@/features/new-year/confetti-shapes";

export type FireworkTone = "primary" | "accent" | "light" | "success" | "danger";

export type TrailPoint = {
  x: number;
  y: number;
};

export type Rocket = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  flightTime: number;
  age: number;
  color: FireworkTone;
  trail: TrailPoint[];
};

export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: FireworkTone;
  size: number;
  gravity: number;
  drag: number;
  flicker: boolean;
  phase: number;
  trail: TrailPoint[];
};

export type Flash = {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: FireworkTone;
  radius: number;
};

export type Fireworks = {
  rockets: Rocket[];
  sparks: Spark[];
  flashes: Flash[];
  nextLaunchAt: number;
};

type Pattern = "peony" | "ring" | "willow" | "chrysanthemum";

const TAU = Math.PI * 2;
const ROCKET_GRAVITY = 210;
const SPARK_GRAVITY = 130;
const WILLOW_GRAVITY = 85;
const SPARK_DRAG = 0.982;
const WILLOW_DRAG = 0.992;
const ROCKET_TRAIL_LENGTH = 10;
const SPARK_TRAIL_LENGTH = 10;
const MAX_SPARKS = 900;
const INITIAL_VOLLEY = 3;
const LAUNCH_INTERVAL_MIN = 0.45;
const LAUNCH_INTERVAL_MAX = 0.95;
const FLIGHT_MIN = 0.8;
const FLIGHT_MAX = 1.25;
const APEX_MIN = 0.07;
const APEX_MAX = 0.26;
const BURST_MIN = 70;
const BURST_MAX = 100;
const CHRYSANTHEMUM_BURST = 110;
const SPARK_LIFE_MIN = 1.2;
const SPARK_LIFE_MAX = 2.2;
const WILLOW_LIFE_MIN = 1.9;
const WILLOW_LIFE_MAX = 2.8;
const FLASH_LIFE = 0.38;
const FIREWORK_TONES: readonly FireworkTone[] = ["primary", "accent", "light", "success", "danger"];

const randomRange = (min: number, max: number): number => min + Math.random() * (max - min);

const pickTone = (): FireworkTone => FIREWORK_TONES[Math.floor(Math.random() * FIREWORK_TONES.length)] ?? "accent";

const pickPattern = (): Pattern => {
  const roll = Math.random();

  if (roll < 0.2) return "ring";
  if (roll < 0.42) return "willow";
  if (roll < 0.72) return "chrysanthemum";

  return "peony";
};

export const createFireworks = (): Fireworks => ({
  rockets: [],
  sparks: [],
  flashes: [],
  nextLaunchAt: 0
});

const launchRocket = (state: Fireworks, width: number, height: number): void => {
  const x = randomRange(width * 0.12, width * 0.88);
  const y = height + randomRange(8, 28);
  const targetX = Math.min(width * 0.88, Math.max(width * 0.12, x + randomRange(-width * 0.28, width * 0.28)));
  const targetY = randomRange(height * APEX_MIN, height * APEX_MAX);
  const flightTime = randomRange(FLIGHT_MIN, FLIGHT_MAX);
  const vx = (targetX - x) / flightTime;
  const vy = (targetY - y - 0.5 * ROCKET_GRAVITY * flightTime * flightTime) / flightTime;

  state.rockets.push({
    x,
    y,
    vx,
    vy,
    targetY,
    flightTime,
    age: 0,
    color: pickTone(),
    trail: [{ x, y }]
  });
};

export const launchVolley = (state: Fireworks, width: number, height: number, count: number): void => {
  for (let index = 0; index < count; index += 1) launchRocket(state, width, height);
};

const addSpark = (state: Fireworks, spark: Omit<Spark, "trail">): void => {
  state.sparks.push({
    ...spark,
    trail: [
      {
        x: spark.x,
        y: spark.y
      }
    ]
  });
};

const explodeRocket = (state: Fireworks, rocket: Rocket): void => {
  const pattern = pickPattern();
  const count = pattern === "chrysanthemum" ? CHRYSANTHEMUM_BURST : Math.round(randomRange(BURST_MIN, BURST_MAX));

  for (let index = 0; index < count; index += 1) {
    let angle = Math.random() * TAU;
    let speed = randomRange(90, 330);
    let color: FireworkTone = index % 9 === 0 ? "light" : rocket.color;
    let life = randomRange(SPARK_LIFE_MIN, SPARK_LIFE_MAX);
    let gravity = SPARK_GRAVITY;
    let drag = SPARK_DRAG;

    if (pattern === "ring") {
      angle = (index / count) * TAU + randomRange(-0.035, 0.035);
      speed = randomRange(175, 215);
      life = randomRange(1.8, 2.4);
      color = index % 6 === 0 ? "light" : rocket.color;
    } else if (pattern === "willow") {
      speed = randomRange(110, 260);
      life = randomRange(WILLOW_LIFE_MIN, WILLOW_LIFE_MAX);
      gravity = WILLOW_GRAVITY;
      drag = WILLOW_DRAG;
      color = index % 3 === 0 ? "light" : "accent";
    } else if (pattern === "chrysanthemum") {
      speed = index % 2 === 0 ? randomRange(220, 340) : randomRange(60, 150);
      color = index % 7 === 0 ? "light" : rocket.color;
    }

    addSpark(state, {
      x: rocket.x,
      y: rocket.y,
      vx: Math.cos(angle) * speed + rocket.vx * 0.12,
      vy: Math.sin(angle) * speed + rocket.vy * 0.1,
      life,
      maxLife: life,
      color,
      size: randomRange(1.2, 2.4),
      gravity,
      drag,
      flicker: Math.random() < 0.35,
      phase: Math.random() * TAU
    });
  }

  state.flashes.push({
    x: rocket.x,
    y: rocket.y,
    life: FLASH_LIFE,
    maxLife: FLASH_LIFE,
    color: rocket.color,
    radius: randomRange(52, 88)
  });

  if (state.sparks.length > MAX_SPARKS) state.sparks.splice(0, state.sparks.length - MAX_SPARKS);
};

export const stepFireworks = (state: Fireworks, options: {
  dt: number;
  time: number;
  width: number;
  height: number;
}): void => {
  const { dt, time, width, height } = options;

  if (time >= state.nextLaunchAt) {
    const count = time < 0.1 ? INITIAL_VOLLEY : 1;
    launchVolley(state, width, height, count);
    state.nextLaunchAt = time + randomRange(LAUNCH_INTERVAL_MIN, LAUNCH_INTERVAL_MAX);
  }

  for (let index = state.rockets.length - 1; index >= 0; index -= 1) {
    const rocket = state.rockets[index];
    rocket.age += dt;
    rocket.vy += ROCKET_GRAVITY * dt;
    rocket.x += rocket.vx * dt;
    rocket.y += rocket.vy * dt;
    rocket.trail.push({
      x: rocket.x,
      y: rocket.y
    });
    if (rocket.trail.length > ROCKET_TRAIL_LENGTH) rocket.trail.shift();

    if (rocket.age >= rocket.flightTime) {
      explodeRocket(state, rocket);
      state.rockets.splice(index, 1);
    }
  }

  for (let index = state.sparks.length - 1; index >= 0; index -= 1) {
    const spark = state.sparks[index];
    spark.life -= dt;

    if (spark.life <= 0) {
      state.sparks.splice(index, 1);
      continue;
    }

    const drag = Math.pow(spark.drag, dt * 60);
    spark.vx *= drag;
    spark.vy = spark.vy * drag + spark.gravity * dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.trail.push({
      x: spark.x,
      y: spark.y
    });
    if (spark.trail.length > SPARK_TRAIL_LENGTH) spark.trail.shift();
  }

  for (let index = state.flashes.length - 1; index >= 0; index -= 1) {
    const flash = state.flashes[index];
    flash.life -= dt;
    if (flash.life <= 0) state.flashes.splice(index, 1);
  }
};

const drawTrail = (context: CanvasRenderingContext2D, points: TrailPoint[], color: string, width: number, alpha: number): void => {
  if (points.length < 2) return;

  context.globalAlpha = alpha;
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);

  for (let index = 1; index < points.length; index += 1) context.lineTo(points[index].x, points[index].y);

  context.stroke();
};

const drawHead = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha: number): void => {
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  context.fill();
  context.globalAlpha = alpha * 0.1;
  context.beginPath();
  context.arc(x, y, radius * 2.2, 0, TAU);
  context.fill();
};

export const drawFireworks = (context: CanvasRenderingContext2D, state: Fireworks, palette: Record<ConfettiTone, string>, time: number): void => {
  context.save();
  context.globalCompositeOperation = "lighter";
  context.lineCap = "round";

  for (const flash of state.flashes) {
    const ratio = Math.max(0, flash.life / flash.maxLife);
    const gradient = context.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, flash.radius);
    gradient.addColorStop(0, palette[flash.color]);
    gradient.addColorStop(0.2, palette[flash.color]);
    gradient.addColorStop(1, "transparent");
    context.globalAlpha = ratio * 0.35;
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(flash.x, flash.y, flash.radius, 0, TAU);
    context.fill();
    context.globalAlpha = ratio * ratio * 0.9;
    context.fillStyle = palette.light;
    context.beginPath();
    context.arc(flash.x, flash.y, 5 + (1 - ratio) * 7, 0, TAU);
    context.fill();
    context.globalAlpha = ratio * 0.12;
    context.strokeStyle = palette[flash.color];
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(flash.x, flash.y, flash.radius * (1 - ratio) + 12, 0, TAU);
    context.stroke();
  }

  for (const rocket of state.rockets) {
    drawTrail(context, rocket.trail, palette[rocket.color], 4, 0.1);
    drawTrail(context, rocket.trail, palette.light, 1.2, 0.75);
    drawHead(context, rocket.x, rocket.y, 1.6, palette.light, 0.95);
    drawHead(context, rocket.x, rocket.y, 3.2, palette[rocket.color], 0.25);
  }

  for (const spark of state.sparks) {
    const fade = Math.pow(Math.max(0, spark.life / spark.maxLife), 0.65);
    const flicker = spark.flicker ? 0.55 + 0.45 * Math.sin(time * 24 + spark.phase) : 1;
    const alpha = fade * flicker;
    drawTrail(context, spark.trail, palette[spark.color], spark.size * 0.65, alpha * 0.55);
    drawHead(context, spark.x, spark.y, spark.size * 0.6, palette[spark.color], alpha);
  }

  context.restore();
};