import { useEffect, useRef } from "react";
import { useNav } from "@/hooks/navigation-provider";
import { useAiSession } from "@/features/ai-builder/session";

const TARGET_CLASS = "ai-target";
const TARGET_MS = 1800;
const TARGET_TRIES = 20;
const TARGET_RETRY_MS = 100;
const SHEET_RADIUS = 16;
const FRAME_RADIUS = 14;
const STROKE = 3;
const BEAM_STOPS = ["a", "b", "c", "d", "e"] as const;

const outline = (width: number, sheetTop: number) => {
  const half = STROKE / 2;
  const arc = SHEET_RADIUS + half;
  const centerY = sheetTop + SHEET_RADIUS;
  const edgeY = centerY - Math.sqrt(arc * arc - (SHEET_RADIUS - half) ** 2);
  const frame = FRAME_RADIUS - half;
  const right = width - half;
  const top = sheetTop - half;

  return [
    `M ${half} ${edgeY}`,
    `L ${half} ${FRAME_RADIUS}`,
    `A ${frame} ${frame} 0 0 1 ${FRAME_RADIUS} ${half}`,
    `L ${width - FRAME_RADIUS} ${half}`,
    `A ${frame} ${frame} 0 0 1 ${right} ${FRAME_RADIUS}`,
    `L ${right} ${edgeY}`,
    `A ${arc} ${arc} 0 0 0 ${width - SHEET_RADIUS} ${top}`,
    `L ${SHEET_RADIUS} ${top}`,
    `A ${arc} ${arc} 0 0 0 ${half} ${edgeY}`,
    "Z"
  ].join(" ");
};

const sheetTopOf = () => {
  const tops = [...document.querySelectorAll<HTMLElement>('[role="dialog"]')]
    .filter((panel) => panel.checkVisibility({ visibilityProperty: true }))
    .map((panel) => panel.getBoundingClientRect().top);

  return tops.length > 0 ? Math.min(...tops) : window.innerHeight;
};

export const FollowOverlay = () => {
  const beamRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);
  const gradientRef = useRef<SVGLinearGradientElement>(null);
  const { calls } = useAiSession();
  const latest = calls[0];

  const { route, push } = useNav();

  useEffect(() => {
    if (!latest?.presenceId || !latest.step) return;

    if (route?.name === "creator" && route.draftId === latest.presenceId) return;

    push({
      name: "creator",
      draftId: latest.presenceId,
      step: latest.step
    });
  }, [latest?.id]);

  useEffect(() => {
    if (!latest || latest.status !== "ok") return;

    let target: Element | null | undefined;
    let tries = 0;
    let hide: ReturnType<typeof setTimeout> | undefined;
    const find = setInterval(() => {
      target = document.querySelector(`[data-tool="${CSS.escape(latest.tool)}"]`)?.firstElementChild;
      tries += 1;

      if (!target && tries < TARGET_TRIES) return;

      clearInterval(find);

      if (!target) return;

      const element = target;
      element.classList.add(TARGET_CLASS);
      element.scrollIntoView({
        block: "center",
        behavior: "smooth"
      });
      hide = setTimeout(() => element.classList.remove(TARGET_CLASS), TARGET_MS);
    }, TARGET_RETRY_MS);

    return () => {
      clearInterval(find);
      clearTimeout(hide);
      target?.classList.remove(TARGET_CLASS);
    };
  }, [latest?.id, latest?.status]);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const width = window.innerWidth;
      const d = outline(width, sheetTopOf());

      beamRef.current?.setAttribute("d", d);
      glowRef.current?.setAttribute("d", d);
      gradientRef.current?.setAttribute("x2", String(width));
      gradientRef.current?.setAttribute("y2", String(window.innerHeight));
      frame = requestAnimationFrame(tick);
    };

    tick();

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      <div className="fixed inset-0 z-[43]" aria-hidden />
      <svg className="ai-fx" aria-hidden>
        <defs>
          <linearGradient ref={gradientRef} id="ai-fx-beam" gradientUnits="userSpaceOnUse" x1="0" y1="0">
            {BEAM_STOPS.map((stop, index) => (
              <stop key={stop} offset={index / (BEAM_STOPS.length - 1)} stopColor={`var(--ai-beam-${stop})`} />
            ))}
          </linearGradient>
          <filter id="ai-fx-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
        </defs>
        <path ref={glowRef} fill="none" stroke="url(#ai-fx-beam)" strokeWidth="28" opacity="0.45" filter="url(#ai-fx-blur)" />
        <path ref={beamRef} fill="none" stroke="url(#ai-fx-beam)" strokeWidth={STROKE} />
      </svg>
    </>
  );
};