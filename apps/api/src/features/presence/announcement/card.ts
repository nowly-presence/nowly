import opentype from "opentype.js";
import sharp from "sharp";
import { FONTS } from "./fonts";
import { CARD_TEMPLATE, TILE_QUAD, TILE_SIZE } from "./card-template";
import { TILE_TEMPLATE } from "./tile-template";

export type CardKind = "published" | "updated";

type Weight = 300 | 400 | 500;
type Style = "white" | "accent" | "grey" | "name";
type Segment = [text: string, style: Style];

const WIDTH = 1920;
const HEIGHT = 1080;
const SUPERSAMPLE = 2;
const TEXT_X = 101;
const TEXT_MAX_WIDTH = 820;
const BASELINES = [399, 532, 665, 733];
const TITLE_CAP = 78.8;
const SUB_CAP = 35.8;
const NAME_LIMIT = 24;

const fonts = new Map<Weight, opentype.Font>();

const font = (weight: Weight): opentype.Font => {
  let loaded = fonts.get(weight);

  if (!loaded) {
    const bytes = Buffer.from(FONTS[weight], "base64");

    loaded = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    fonts.set(weight, loaded);
  }

  return loaded;
};

type Palette = {
  background: string;
  text: string;
  muted: string;
  ghostOpacity: number;
};

const DARK_PALETTE: Palette = {
  background: "#07080C",
  text: "#E4F2FF",
  muted: "#808E9B",
  ghostOpacity: 0.4
};

const LIGHT_PALETTE: Palette = {
  background: "#EEF5FC",
  text: "#07080C",
  muted: "#4A5560",
  ghostOpacity: 0.035
};

const luma = (hex: string): number => {
  const value = Number.parseInt(hex.slice(1), 16);

  return (0.299 * ((value >> 16) & 255) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255)) / 255;
};

const channelLuminance = (value: number): number => {
  const normalized = value / 255;

  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex: string): number => {
  const value = Number.parseInt(hex.slice(1), 16);

  return 0.2126 * channelLuminance((value >> 16) & 255) + 0.7152 * channelLuminance((value >> 8) & 255) + 0.0722 * channelLuminance(value & 255);
};

const contrast = (a: string, b: string): number => {
  const first = luminance(a);
  const second = luminance(b);

  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};

// A dark accent switches the card to a light background so its text keeps enough contrast.
export const paletteFor = (accent: string): Palette =>
  contrast(accent, DARK_PALETTE.background) >= contrast(accent, LIGHT_PALETTE.background) ? DARK_PALETTE : LIGHT_PALETTE;

// 0.5 up to the luminance of the original red accent, fading to 0.18 for white.
export const haloOpacity = (accent: string): number => Math.round((0.5 - (Math.max(0, luma(accent) - 0.33) * 0.32) / 0.67) * 1000) / 1000;

export const normalizeAccent = (color: string | undefined | null): string | null => {
  const match = color?.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];

  if (!match) return null;

  return `#${match.length === 3 ? [...match].map((c) => c + c).join("") : match}`.toLowerCase();
};

const line = (segments: Segment[], baseline: number, accent: string, scale: number, palette: Palette): {
  svg: string;
  width: number;
} => {
  let x = TEXT_X;
  const paths: string[] = [];

  for (const [raw, style] of segments) {
    const title = style === "white" || style === "accent";
    const weight: Weight = style === "name" ? 500 : title ? 400 : 300;
    const face = font(weight);
    const cap = (((title ? TITLE_CAP : SUB_CAP) * scale) / ((face.tables.os2?.sCapHeight as number | undefined) ?? 700)) * face.unitsPerEm;
    const text = [...raw].filter((char) => face.charToGlyphIndex(char) !== 0).join("");
    const fill = style === "white" ? palette.text : style === "grey" ? palette.muted : accent;

    paths.push(`<path d="${face.getPath(text, x, baseline, cap).toPathData(2)}" fill="${fill}"/>`);
    x += face.getAdvanceWidth(text, cap);
  }

  return {
    svg: paths.join("\n"),
    width: x - TEXT_X
  };
};

const lines = (kind: CardKind, name: string): Segment[][] =>
  kind === "updated"
    ? [
        [[name, "white"]],
        [
          ["just got ", "white"],
          ["updated", "accent"]
        ],
        [["See what changed in", "grey"]],
        [["this presence.", "grey"]]
      ]
    : [
        [["New presence,", "white"]],
        [
          ["just ", "white"],
          ["dropped", "accent"]
        ],
        [
          [name, "name"],
          [" is ready to use.", "grey"]
        ],
        [["Add it in Nowly and try it.", "grey"]]
      ];

export const buildText = (kind: CardKind, rawName: string, accent: string, palette = paletteFor(accent)): string => {
  const name = rawName.trim().slice(0, NAME_LIMIT) || "Presence";
  const drawn = lines(kind, name).map((segments, index) => {
    const first = line(segments, BASELINES[index], accent, 1, palette);

    // A long name shrinks to stay clear of the tile.
    return first.width > TEXT_MAX_WIDTH ? line(segments, BASELINES[index], accent, TEXT_MAX_WIDTH / first.width, palette).svg : first.svg;
  });

  return drawn.join("\n");
};

// Perspective-warps the flat tile into the quad of the 3D tile (bilinear, premultiplied alpha).
export const warpTile = (flat: Buffer, flatSize: number, size: number): Buffer => {
  const quad = TILE_QUAD.map(([x, y]) => [(x * size) / TILE_SIZE, (y * size) / TILE_SIZE] as const);

  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
  // Square-to-quad homography (Heckbert).
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const h = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h] as const;
  // Invert the 3x3 [[a,b,c],[d,e,f],[g,h,1]] to map output pixels back to the unit square.
  const [a, b, c, d, e, f] = m;
  const inv = [e - f * h, c * h - b, b * f - c * e, f * g - d, a - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
  const out = Buffer.alloc(size * size * 4);

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const w = inv[6] * px + inv[7] * py + inv[8];
      const u = ((inv[0] * px + inv[1] * py + inv[2]) / w) * flatSize - 0.5;
      const v = ((inv[3] * px + inv[4] * py + inv[5]) / w) * flatSize - 0.5;

      if (u < -1 || v < -1 || u > flatSize || v > flatSize) continue;

      const ux = Math.floor(u);
      const vy = Math.floor(v);
      const fx = u - ux;
      const fy = v - vy;
      const at = (sx: number, sy: number, channel: number): number =>
        sx < 0 || sy < 0 || sx >= flatSize || sy >= flatSize ? 0 : flat[(sy * flatSize + sx) * 4 + channel];
      const o = (py * size + px) * 4;
      let alpha = 0;
      const sum = [0, 0, 0];

      for (const [sx, sy, weight] of [
        [ux, vy, (1 - fx) * (1 - fy)],
        [ux + 1, vy, fx * (1 - fy)],
        [ux, vy + 1, (1 - fx) * fy],
        [ux + 1, vy + 1, fx * fy]
      ] as const) {
        const pa = at(sx, sy, 3) * weight;

        alpha += pa;

        for (let ch = 0; ch < 3; ch++) sum[ch] += at(sx, sy, ch) * pa;
      }

      if (alpha <= 0) continue;

      for (let ch = 0; ch < 3; ch++) out[o + ch] = Math.round(sum[ch] / alpha);

      out[o + 3] = Math.round(alpha);
    }
  }

  return out;
};

const flatTile = async (logo: Buffer): Promise<Buffer> => {
  const prepared = await sharp(logo).resize(300, 300, { fit: "fill" }).png().toBuffer();

  const svg = TILE_TEMPLATE.replace("{{LOGO}}", prepared.toString("base64"));

  return sharp(Buffer.from(svg), { density: 72 * 2 })
    .resize(TILE_SIZE, TILE_SIZE)
    .ensureAlpha()
    .raw()
    .toBuffer();
};

// Average color of the logo, used when the presence declares none.
export const logoAccent = async (logo: Buffer): Promise<string> => {
  const { dominant } = await sharp(logo).stats();

  return `#${[dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

export const renderCard = async (input: {
  kind: CardKind;
  name: string;
  logo: Buffer;
  accent?: string | null;
}): Promise<Buffer> => {
  const accent = normalizeAccent(input.accent) ?? (await logoAccent(input.logo));
  const palette = paletteFor(accent);
  const size = TILE_SIZE * SUPERSAMPLE;
  const warped = warpTile(await flatTile(input.logo), TILE_SIZE, size);
  const tile = await sharp(warped, {
    raw: {
      width: size,
      height: size,
      channels: 4
    }
  })
    .png()
    .toBuffer();

  const svg = CARD_TEMPLATE.replace("{{TILE}}", tile.toString("base64"))
    .replaceAll("{{ACCENT}}", accent)
    .replaceAll("{{OPACITY}}", String(haloOpacity(accent)))
    .replaceAll("{{BACKGROUND}}", palette.background)
    .replaceAll("{{GHOST_OPACITY}}", String(palette.ghostOpacity))
    .replace("</g>\n<defs>", `${buildText(input.kind, input.name, accent, palette)}\n</g>\n<defs>`);

  return sharp(Buffer.from(svg)).resize(WIDTH, HEIGHT).png().toBuffer();
};