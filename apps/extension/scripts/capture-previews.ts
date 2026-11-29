import { spawn } from "child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { createServer } from "vite";
import { findCosmetics } from "./assemble-cosmetic";
import { COSMETICS_DIR, ROOT } from "./config";
import { readCosmeticSource } from "./cosmetic-source";

const PREVIEW_PORT = 5199;
const DEBUG_PORT = 9339;
const WIDTH = 400;
const HEIGHT = 720;
const SETTLE_MS = 6000;
const POLL_MS = 250;
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const only = process.argv.slice(2);

type Scene = {
  with?: string[];
  view?: string;
  settle?: number;
  act?: "move" | "switch" | "zone";
};

const SCENES: Record<string, Scene> = {
  hats: {
    with: ["penguin", "cat"]
  },
  "star-trail": { act: "move" },
  "spark-switches": {
    view: "settings",
    act: "switch"
  },
  confetti: { settle: 1600 },
  pandora: { act: "zone" }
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

process.env.NOWLY_PREVIEW_PORT = String(PREVIEW_PORT);
process.env.NOWLY_PREVIEW_CHANNEL = "stable";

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
    deviceScaleFactor: 1.5,
    mobile: false
  });

  for (const folder of findCosmetics(join(COSMETICS_DIR, "src"))) {
    const id = String(readCosmeticSource(folder).manifest.id);

    if (only.length > 0 ? !only.includes(id) : id.endsWith("-demo")) continue;

    const scene = SCENES[id] ?? {};
    const packages = [...(scene.with ?? []), id].join(",");
    await page.send("Page.navigate", { url: `http://127.0.0.1:${PREVIEW_PORT}/?packages=${packages}&lang=en&capture=1&view=${scene.view ?? "activity"}` });
    await wait(scene.settle ?? SETTLE_MS);

    if (scene.act === "move") for (let step = 0; step <= 24; step += 1) {
      await page.send("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: 60 + step * 12,
        y: 300 + Math.sin(step / 3) * 60
      });
      await wait(30);
    }

    if (scene.act === "switch" || scene.act === "zone") {
      const selector = scene.act === "switch" ? '[data-cosmetic="switch"]' : "button[style*='important']";
      const { result } = await page.send("Runtime.evaluate", {
        expression: `(() => { const element = [...document.querySelectorAll(${JSON.stringify(selector)})].filter((node) => node.getBoundingClientRect().width > 0).at(${scene.act === "zone" ? -1 : 0}); if (!element) return null; const r = element.getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); })()`,
        returnByValue: true
      });

      const value =
        typeof result === "object" && result !== null && "value" in result && typeof result.value === "string"
          ? (JSON.parse(result.value) as {
              x: number;
              y: number;
            })
          : null;

      if (value) {
        for (const type of ["mousePressed", "mouseReleased"])
          await page.send("Input.dispatchMouseEvent", {
            type,
            x: value.x,
            y: value.y,
            button: "left",
            clickCount: 1
          });

        await wait(scene.act === "zone" ? 1400 : 250);
      }
    }

    const { data } = await page.send("Page.captureScreenshot", { format: "png" });

    if (typeof data !== "string") throw new Error(`No screenshot for ${id}`);

    writeFileSync(join(folder, "preview.png"), Buffer.from(data, "base64"));
    console.log(`  ✔ ${id}`);
  }

  page.close();
} finally {
  chrome.kill();
  await server.close();
  await wait(POLL_MS * 4);
  rmSync(profile, {
    recursive: true,
    force: true
  });
}

console.log("  Run pnpm cosmetic build to include the previews in the packages.");