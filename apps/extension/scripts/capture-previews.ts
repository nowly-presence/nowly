import { spawn } from "child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { createServer } from "vite";
import { findCosmetics } from "./assemble-cosmetic";
import { COSMETICS_DIR, ROOT } from "./config";
import { readCosmeticSource } from "./cosmetic-source";
import { objectModel, objectPackage, OBJECT_ID, themeModel, THEME_TOKENS, type ThemeTokens } from "./preview-object";
import { FALLBACK_PALETTE, OUTPUT_WIDTH, showcase, type StagePalette } from "./preview-showcase";

const PREVIEW_PORT = 5199;
const DEBUG_PORT = 9339;
const WIDTH = 400;
const HEIGHT = 720;
const SCALE = 3;
const SUBJECT_SPACE = 0.8;
const SUBJECT_PADDING = 6;
const MAX_CLIP_SCALE = 4;
const ALPHA_FLOOR = 16;
const SETTLE_MS = 6000;
const STAGE_MS = 600;
const POLL_MS = 250;
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const only = process.argv.slice(2);

type Scene = {
  with?: string[];
  settle?: number;
  focus?: string;
  hide?: string;
};

type Box = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

type Clip = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type Mode = "model" | "element" | "object" | "theme";

const SCENES: Record<string, Scene> = {
  hats: {
    with: ["penguin"]
  },
  dragon: { settle: 24000 },
  "neon-logo": { focus: "logo" },
  "boost-logo": { focus: "logo" },
  vinyl: {
    focus: "artwork",
    hide: '#root main [data-cosmetic="artwork"] img'
  }
};

const ALONE_CSS = "html, body { background: transparent !important; } #root main, #root aside { opacity: 0 !important; }";

const focusCss = ({ focus, hide }: Scene) =>
  `html, body { background: transparent !important; }
  #root main *, #root aside, #root aside * { visibility: hidden !important; }
  #root main [data-cosmetic="${focus}"], #root main [data-cosmetic="${focus}"] * { visibility: visible !important; }
  ${hide ? `${hide} { visibility: hidden !important; }` : ""}`;

const TOKENS_SCRIPT = `JSON.stringify(["--surface", "--neutral", "--secondary"].map((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()))`;

const THEME_TOKENS_SCRIPT = `(() => {
  const style = getComputedStyle(document.documentElement);
  const ctx = document.createElement("canvas").getContext("2d");
  const rgb = (name) => {
    ctx.fillStyle = style.getPropertyValue(name).trim();
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  };
  return JSON.stringify(Object.fromEntries(${JSON.stringify(THEME_TOKENS)}.map((name) => [name, rgb(name)])));
})()`;

const BOXES_SCRIPT = (focus: string | undefined) => `(() => {
  const boxes = [];
  for (const frame of document.querySelectorAll("iframe")) {
    const canvas = frame.contentDocument?.querySelector("canvas");
    if (!canvas || canvas.width === 0 || canvas.height === 0) continue;
    const { data, width, height } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
    let left = width, top = height, right = -1, bottom = -1;
    for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) if (data[(y * width + x) * 4 + 3] > ${ALPHA_FLOOR}) {
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    if (right < 0) continue;
    const rect = frame.getBoundingClientRect();
    const ratio = rect.width / width;
    boxes.push({ left: rect.left + left * ratio, top: rect.top + top * ratio, right: rect.left + (right + 2) * ratio, bottom: rect.top + (bottom + 2) * ratio });
  }
  ${focus ? `for (const element of document.querySelectorAll('#root main [data-cosmetic="${focus}"]')) { const r = element.getBoundingClientRect(); if (r.width > 0) boxes.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom }); }` : ""}
  return JSON.stringify(boxes);
})()`;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const modeOf = (slot: unknown, scene: Scene): Mode => {
  if (slot === "companion") return "model";

  if (scene.focus) return "element";

  return slot === "theme" ? "theme" : "object";
};

const tightClip = (boxes: Box[]): Clip => {
  const left = clamp(Math.min(...boxes.map((box) => box.left)) - SUBJECT_PADDING, 0, WIDTH);
  const top = clamp(Math.min(...boxes.map((box) => box.top)) - SUBJECT_PADDING, 0, HEIGHT);
  const right = clamp(Math.max(...boxes.map((box) => box.right)) + SUBJECT_PADDING, left + 1, WIDTH);
  const bottom = clamp(Math.max(...boxes.map((box) => box.bottom)) + SUBJECT_PADDING, top + 1, HEIGHT);
  return {
    x: left,
    y: top,
    width: right - left,
    height: bottom - top
  };
};

const stringResult = (response: Record<string, unknown>): string | null => {
  const { result } = response;
  return typeof result === "object" && result !== null && "value" in result && typeof result.value === "string" ? result.value : null;
};

const paletteOf = (raw: string | null): StagePalette => {
  const [surface, neutral, secondary] = raw ? (JSON.parse(raw) as string[]) : [];
  return {
    surface: surface || FALLBACK_PALETTE.surface,
    neutral: neutral || FALLBACK_PALETTE.neutral,
    secondary: secondary || FALLBACK_PALETTE.secondary
  };
};

if (!existsSync(CHROME)) throw new Error(`Chrome not found at ${CHROME}: set CHROME_PATH.`);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const pageSocket = async (): Promise<string> => {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const targets = (await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`)).json()) as {
        type: string;
        webSocketDebuggerUrl: string;
      }[];
      const page = targets.find((target) => target.type === "page");

      if (page) return page.webSocketDebuggerUrl;
    } catch {
      await wait(POLL_MS);
    }

    await wait(POLL_MS);
  }

  throw new Error("Chrome did not open a page");
};

const connect = async (url: string) => {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  let next = 0;
  const pending = new Map<number, (result: Record<string, unknown>) => void>();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data)) as {
      id?: number;
      result?: Record<string, unknown>;
    };

    if (message.id !== undefined) pending.get(message.id)?.(message.result ?? {});
  });

  return {
    send: (method: string, params: Record<string, unknown> = {}) =>
      new Promise<Record<string, unknown>>((resolve) => {
        next += 1;
        pending.set(next, resolve);
        socket.send(
          JSON.stringify({
            id: next,
            method,
            params
          })
        );
      }),
    close: () => socket.close()
  };
};

type Page = Awaited<ReturnType<typeof connect>>;

const evaluate = async (page: Page, expression: string) =>
  stringResult(
    await page.send("Runtime.evaluate", {
      expression,
      returnByValue: true
    })
  );

const open = async (page: Page, packages: string, scene: Scene) => {
  await page.send("Page.navigate", { url: `http://127.0.0.1:${PREVIEW_PORT}/?packages=${packages}&lang=en&capture=1&view=activity&theme=dark` });
  await wait(scene.settle ?? SETTLE_MS);
};

const capture = async (page: Page, clip: Clip, scale: number): Promise<Buffer> => {
  const { data } = await page.send("Page.captureScreenshot", {
    format: "png",
    clip: { ...clip, scale }
  });

  if (typeof data !== "string") throw new Error("No screenshot");

  return Buffer.from(data, "base64");
};

process.env.NOWLY_PREVIEW_PORT = String(PREVIEW_PORT);
process.env.NOWLY_PREVIEW_CHANNEL = "stable";

const objectFile = join(COSMETICS_DIR, "dist", `${OBJECT_ID}.json`);

const stageObject = (model: string) => writeFileSync(objectFile, JSON.stringify(objectPackage(model)));

mkdirSync(join(COSMETICS_DIR, "dist"), { recursive: true });

const server = await createServer({
  configFile: join(ROOT, "scripts", "preview.config.ts"),
  logLevel: "warn"
});

await server.listen();

const profile = mkdtempSync(join(tmpdir(), "nowly-capture-"));
const chrome = spawn(CHROME, ["--headless=new", "--hide-scrollbars", `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${profile}`, "about:blank"], {
  stdio: "ignore"
});

try {
  const page = await connect(await pageSocket());
  await page.send("Emulation.setDeviceMetricsOverride", {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: SCALE,
    mobile: false
  });

  for (const folder of findCosmetics(join(COSMETICS_DIR, "src"))) {
    const { manifest } = readCosmeticSource(folder);
    const id = String(manifest.id);

    if (only.length > 0 ? !only.includes(id) : id.endsWith("-demo")) continue;

    const scene = SCENES[id] ?? {};
    const mode = modeOf(manifest.slot, scene);
    const packages = [...(scene.with ?? []), id].join(",");

    if (mode === "object") stageObject(objectModel(id));

    await open(page, mode === "object" ? OBJECT_ID : packages, scene);
    const palette = paletteOf(await evaluate(page, TOKENS_SCRIPT));

    if (mode === "theme") {
      const tokens = await evaluate(page, THEME_TOKENS_SCRIPT);

      if (!tokens) throw new Error(`No tokens for ${id}`);

      stageObject(await themeModel(JSON.parse(tokens) as ThemeTokens));
      await open(page, OBJECT_ID, scene);
    }

    await page.send("Runtime.evaluate", {
      expression: `document.head.append(Object.assign(document.createElement("style"), { textContent: ${JSON.stringify(mode === "element" ? focusCss(scene) : ALONE_CSS)} }))`
    });
    await page.send("Emulation.setDefaultBackgroundColorOverride", {
      color: {
        r: 0,
        g: 0,
        b: 0,
        a: 0
      }
    });
    await wait(STAGE_MS);

    const raw = await evaluate(page, BOXES_SCRIPT(scene.focus));

    const drawn = raw ? (JSON.parse(raw) as Box[]) : [];

    if (drawn.length === 0) throw new Error(`Nothing drawn for ${id}`);

    const clip = tightClip(drawn);
    const scale = mode === "element" ? clamp((OUTPUT_WIDTH * SUBJECT_SPACE) / (clip.width * SCALE), 1, MAX_CLIP_SCALE) : 1;
    const preview = await showcase(await capture(page, clip, scale), palette, mode !== "element");

    await page.send("Emulation.setDefaultBackgroundColorOverride", {});
    writeFileSync(join(folder, "preview.png"), preview);
    console.log(`  ✔ ${id} (${mode})`);
  }

  page.close();
} finally {
  chrome.kill();
  rmSync(objectFile, { force: true });
  await server.close();
  await wait(POLL_MS * 4);
  rmSync(profile, {
    recursive: true,
    force: true
  });
}

console.log("  Run pnpm cosmetic build to include the previews in the packages.");