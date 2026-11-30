import sharp from "sharp";

export const OUTPUT_WIDTH = 640;
export const OUTPUT_HEIGHT = 400;

export type StagePalette = {
  surface: string;
  neutral: string;
  secondary: string;
};

export const FALLBACK_PALETTE: StagePalette = {
  surface: "#13163a",
  neutral: "#0a0c1f",
  secondary: "#9aa3c7"
};

const SUBJECT_SPACE = 0.8;
const FLOOR_Y = 0.9;
const GLOW_OPACITY = 0.3;

const stage = ({ surface, neutral, secondary }: StagePalette, floor: number, shadowWidth: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${OUTPUT_WIDTH}" height="${OUTPUT_HEIGHT}">
    <defs>
      <radialGradient id="light" cx="50%" cy="100%" r="80%"><stop offset="0" stop-color="${surface}"/><stop offset="0.35" stop-color="${surface}"/><stop offset="1" stop-color="${neutral}"/></radialGradient>
      <radialGradient id="glow" cx="50%" cy="100%" r="70%"><stop offset="0" stop-color="${secondary}" stop-opacity="${GLOW_OPACITY}"/><stop offset="1" stop-color="${secondary}" stop-opacity="0"/></radialGradient>
      <radialGradient id="shadow"><stop offset="0" stop-color="#000" stop-opacity="0.5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${OUTPUT_WIDTH}" height="${OUTPUT_HEIGHT}" fill="url(#light)"/>
    <rect width="${OUTPUT_WIDTH}" height="${OUTPUT_HEIGHT}" fill="url(#glow)"/>
    <ellipse cx="${OUTPUT_WIDTH / 2}" cy="${floor}" rx="${shadowWidth}" ry="${Math.max(10, shadowWidth * 0.12)}" fill="url(#shadow)"/>
  </svg>`;

export const showcase = async (subject: Buffer, palette: StagePalette, pixelated: boolean) => {
  const source = await sharp(subject).metadata();

  const width = source.width ?? OUTPUT_WIDTH;
  const height = source.height ?? OUTPUT_HEIGHT;
  const fit = Math.min((OUTPUT_WIDTH * SUBJECT_SPACE) / width, (OUTPUT_HEIGHT * SUBJECT_SPACE) / height);
  const placed = await sharp(subject)
    .resize({
      width: Math.max(1, Math.round(width * fit)),
      height: Math.max(1, Math.round(height * fit)),
      kernel: pixelated && fit > 1 ? "nearest" : "lanczos3"
    })
    .toBuffer({ resolveWithObject: true });

  const floor = Math.round(OUTPUT_HEIGHT * FLOOR_Y);

  return sharp(Buffer.from(stage(palette, floor, Math.max(40, placed.info.width * 0.55))))
    .composite([
      {
        input: placed.data,
        left: Math.round((OUTPUT_WIDTH - placed.info.width) / 2),
        top: Math.max(0, floor - placed.info.height)
      }
    ])
    .png()
    .toBuffer();
};