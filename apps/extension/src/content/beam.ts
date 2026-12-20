const BEAM_ID = "nowly-beam";
const BEAM_Z_INDEX = 2147483647;
const BEAM_PULSE_MS = 2400;
const BEAM_FADE_MS = 400;
const BEAM_COLORS = ["#22d3ee", "#818cf8", "#f472b6", "#fb923c", "#4ade80"];

let hideTimer: ReturnType<typeof setTimeout> | undefined;

export const showBeam = (ms: number): void => {
  let beam = document.getElementById(BEAM_ID);

  if (!beam) {
    beam = document.createElement("div");
    beam.id = BEAM_ID;
    beam.style.cssText = `position:fixed;inset:0;z-index:${BEAM_Z_INDEX};pointer-events:none;border:3px solid ${BEAM_COLORS[1]};box-shadow:inset 0 0 36px 4px ${BEAM_COLORS[1]}99,inset 0 0 90px 10px ${BEAM_COLORS[2]}44;border-image:linear-gradient(135deg,${BEAM_COLORS.join(",")}) 1;`;
    beam.animate(
      [
        { opacity: 0.55 },
        { opacity: 1 },
        { opacity: 0.55 }
      ],
      {
        duration: BEAM_PULSE_MS,
        iterations: Infinity
      }
    );
    document.documentElement.append(beam);
  }

  beam.style.opacity = "1";
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    beam?.remove();
  }, ms + BEAM_FADE_MS);
};