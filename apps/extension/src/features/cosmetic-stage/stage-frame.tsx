import { useEffect, useRef, useState } from "react";
import type { CosmeticManifest, CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { readScene } from "@/features/cosmetic-stage/scene-snapshot";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { HEALTHY_AFTER_MS, markHealthy, markStarted, PACKAGE_STARTS_KEY, readStarts } from "@/lib/cosmetics/crash-guard";
import { parseSandboxMessage, type CosmeticZone, type HostMessage, type Point, type SceneSnapshot } from "@/shared/cosmetic-protocol";

const IDLE_MS = 1500;
const CALM_IN_S = 2;
const CALM_OUT_S = 0.25;
const REFRESH_MS = 300;
const MAX_FRAME_S = 0.05;
const SILENCE_MS = 5000;
const WATCH_MS = 1000;
const ACTIVITY_EVENTS = ["pointermove", "pointerdown", "keydown", "wheel"] as const;
const SWITCH = '[data-cosmetic="switch"]';

const LAYER_STYLES = {
  front: {
    position: "fixed",
    inset: "0",
    "z-index": "35"
  },
  back: {
    position: "absolute",
    inset: "0",
    "z-index": "-10"
  }
} as const;

const FRAME_STYLE = {
  "pointer-events": "none",
  width: "100%",
  height: "100%",
  border: "0",
  margin: "0",
  padding: "0",
  opacity: "1",
  display: "block",
  "color-scheme": "light",
  transform: "none",
  filter: "none"
};

const ZONE_STYLE = {
  position: "fixed",
  "z-index": "36",
  background: "transparent",
  border: "0",
  margin: "0",
  padding: "0",
  opacity: "0",
  display: "block",
  "pointer-events": "auto",
  transform: "none"
};

const pin = (element: HTMLElement | null, styles: Record<string, string>) => {
  if (!element) return;

  for (const [name, value] of Object.entries(styles)) element.style.setProperty(name, value, "important");
};

const sandboxUrl = () => (import.meta.env.VITE_PREVIEW ? "/sandbox.html" : chrome.runtime.getURL("sandbox/index.html"));

const recordStarts = async (update: (starts: ReturnType<typeof readStarts>) => ReturnType<typeof readStarts>) => {
  const stored = await chrome.storage.local.get(PACKAGE_STARTS_KEY);
  await chrome.storage.local.set({ [PACKAGE_STARTS_KEY]: update(readStarts(stored[PACKAGE_STARTS_KEY])) });
};

export const StageFrame = ({ layer, packages, day, visits, equipped }: {
  layer: CosmeticManifest["layer"];
  packages: CosmeticPackage[];
  day: string;
  visits: number;
  equipped: string[];
}) => {
  const ref = useRef<HTMLIFrameElement>(null);
  const packagesRef = useRef(packages);
  const readyRef = useRef(false);
  packagesRef.current = packages;
  const { locale } = useI18n();
  const world = useRef({
    day,
    visits,
    equipped,
    language: locale
  });
  world.current = {
    day,
    visits,
    equipped,
    language: locale
  };
  const [zones, setZones] = useState<CosmeticZone[]>([]);
  const [silent, setSilent] = useState(false);
  const { state } = useExtensionState();
  const activity = state.activity?.slug;

  const send = (message: HostMessage) => ref.current?.contentWindow?.postMessage(message, "*");

  const loadMessage = (): HostMessage => ({
    type: "load",
    cosmetics: packagesRef.current.map(({ manifest, files }) => ({
      id: manifest.id,
      order: manifest.order,
      script: files["script.js"] ?? "",
      files
    }))
  });

  const variablesOf = () => [...new Set(packagesRef.current.flatMap(({ manifest }) => manifest.variables))];

  useEffect(() => {
    if (silent) return;

    let request = 0;
    let last = performance.now();
    let heardAt = last;
    let activeAt = last;
    let refreshedAt = 0;
    let calm = 0;
    let scene = readScene(variablesOf());
    let cursor: Point | null = null;
    let moved: SceneSnapshot["moved"] = null;
    let taps: Point[] = [];
    let shown = "[]";
    let loads = 0;
    let started = false;
    let healthy = 0;

    const stop = () => {
      setZones([]);
      setSilent(true);
    };

    const loop = (now: number) => {
      request = requestAnimationFrame(loop);
      const delta = Math.min(MAX_FRAME_S, Math.max(0, (now - last) / 1000));
      last = now;

      if (now - refreshedAt > REFRESH_MS) {
        refreshedAt = now;
        scene = readScene(variablesOf());
      }

      const resting = now - activeAt > IDLE_MS;
      calm = Math.min(1, Math.max(0, calm + (resting ? delta / CALM_IN_S : -delta / CALM_OUT_S)));
      send({
        type: "frame",
        scene: { ...scene, ...world.current, calm, cursor, moved, taps }
      });
      moved = null;
      taps = [];
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== ref.current?.contentWindow) return;

      const message = parseSandboxMessage(event.data);

      if (!message) return;

      heardAt = performance.now();

      if (message.type === "error") console.warn(`Cosmetic ${message.cosmetic} stopped: ${message.message}`);

      if (message.type === "zones") {
        const owners = new Set(packagesRef.current.map(({ manifest }) => manifest.id));
        const owned = message.zones.filter((zone) => owners.has(zone.cosmetic));

        const next = JSON.stringify(owned);

        if (next === shown) return;

        shown = next;
        setZones(owned);
      }

      if (message.type !== "ready" || started) return;

      started = true;
      readyRef.current = true;
      void recordStarts((starts) => markStarted(starts, packagesRef.current));
      healthy = window.setTimeout(() => void recordStarts((starts) => markHealthy(starts, packagesRef.current)), HEALTHY_AFTER_MS);
      send(loadMessage());
      cancelAnimationFrame(request);
      request = requestAnimationFrame(loop);
    };

    const onLoad = () => {
      loads += 1;

      if (loads > 1) stop();
    };

    const onActivity = () => {
      activeAt = performance.now();
    };
    const onPointerMove = (event: PointerEvent) => {
      moved = {
        fromX: moved?.fromX ?? cursor?.x ?? event.clientX,
        toX: event.clientX,
        y: event.clientY
      };
      cursor = {
        x: event.clientX,
        y: event.clientY
      };
    };
    const onPointerDown = (event: PointerEvent) => {
      taps.push({
        x: event.clientX,
        y: event.clientY
      });
      const target = event.target instanceof Element ? event.target.closest(SWITCH) : null;

      if (!target) return;

      const rect = target.getBoundingClientRect();
      send({
        type: "event",
        name: "switch",
        at: {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2
        }
      });
    };
    const onPointerLeave = () => {
      cursor = null;
    };
    const onVisibility = () => {
      heardAt = performance.now();
    };
    const onScroll = () => {
      refreshedAt = 0;
    };
    const watch = window.setInterval(() => {
      if (document.visibilityState !== "visible" || performance.now() - heardAt <= SILENCE_MS) return;

      stop();
    }, WATCH_MS);

    const frame = ref.current;
    window.addEventListener("message", onMessage);
    frame?.addEventListener("load", onLoad);

    for (const name of ACTIVITY_EVENTS)
      window.addEventListener(name, onActivity, {
        capture: true,
        passive: true
      });

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, {
      capture: true,
      passive: true
    });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true
    });

    if (frame) frame.src = sandboxUrl();

    return () => {
      cancelAnimationFrame(request);
      window.clearInterval(watch);
      window.clearTimeout(healthy);

      readyRef.current = false;

      if (started) void recordStarts((starts) => markHealthy(starts, packagesRef.current));

      window.removeEventListener("message", onMessage);
      frame?.removeEventListener("load", onLoad);

      for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, onActivity, { capture: true });

      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("scroll", onScroll, { capture: true });
      setZones([]);
    };
  }, [silent]);

  useEffect(() => {
    if (readyRef.current) send(loadMessage());
  }, [packages]);

  useEffect(() => {
    if (activity) send({
      type: "event",
      name: "activity-start"
    });
  }, [activity]);

  if (silent) return null;

  return (
    <>
      <iframe
        ref={(element) => {
          ref.current = element;
          pin(element, { ...FRAME_STYLE, ...LAYER_STYLES[layer] });
        }}
        aria-hidden
        tabIndex={-1}
        title={layer}
        sandbox={import.meta.env.VITE_PREVIEW ? undefined : "allow-scripts"}
        data-cosmetic={layer === "back" ? "stage-back" : undefined}
      />
      {zones.map((zone) => (
        <button
          key={`${zone.cosmetic}:${zone.id}`}
          ref={(element) =>
            pin(element, {
              ...ZONE_STYLE,
              left: `${zone.rect.x}px`,
              top: `${zone.rect.y}px`,
              width: `${zone.rect.width}px`,
              height: `${zone.rect.height}px`
            })
          }
          type="button"
          aria-label={zone.label}
          title={zone.label}
          onClick={() =>
            send({
              type: "event",
              name: "zone-click",
              cosmetic: zone.cosmetic,
              zone: zone.id
            })
          }
        />
      ))}
    </>
  );
};