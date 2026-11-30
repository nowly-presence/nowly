import { readFileSync } from "fs";
import { join } from "path";
import sharp from "sharp";
import { cosmeticPackageSchema, type CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { COSMETICS_DIR } from "./config";

export const OBJECT_ID = "preview-object-demo";
export const THEME_TOKENS = ["--primary", "--secondary", "--tertiary", "--tertiary-accent"] as const;

export type Rgb = [number, number, number];
export type ThemeTokens = Record<(typeof THEME_TOKENS)[number], Rgb>;

type Element = {
  name: string;
  faces: Record<
    string,
    {
      uv: [number, number, number, number];
    }
  >;
};

type Model = {
  elements: Element[];
  textures: {
    source: string;
  }[];
};

const THEME_MODEL = "paint-pot.bbmodel";
const MODEL_PATH = "models/object.bbmodel";
const MODELS = join(COSMETICS_DIR, "models");
const PNG_PREFIX = "data:image/png;base64,";
const METAL_WHITENESS = 0.6;
const HIGHLIGHT = 0.4;
const WHITE = 255;
const CHANNELS = 4;
const LUMA = [0.2126, 0.7152, 0.0722] as const;
const SCALE = 2.4;
const YAW = 0.55;
const PITCH = 0.42;
const FLOOR = 0.6;

const script = `const model = cosmetic.model("${MODEL_PATH}");
cosmetic.frame((ctx, scene) => {
  ctx.translate(scene.width / 2, scene.height * ${FLOOR});
  cosmetic.draw(ctx, model, { scale: ${SCALE}, yaw: ${YAW}, pitch: ${PITCH} });
});`;

const towardsWhite = (color: Rgb, amount: number): Rgb => [
  color[0] + (WHITE - color[0]) * amount,
  color[1] + (WHITE - color[1]) * amount,
  color[2] + (WHITE - color[2]) * amount
];

const materialsOf = (tokens: ThemeTokens): [string, Rgb][] => [
  ["body_", tokens["--secondary"]],
  [
    "rim_",
    towardsWhite(tokens["--secondary"], METAL_WHITENESS)
  ],
  ["label", tokens["--tertiary"]],
  ["accent_", tokens["--tertiary-accent"]],
  ["paint_", tokens["--primary"]]
];

const recolour = async (model: Model, tokens: ThemeTokens): Promise<string> => {
  const png = Buffer.from(model.textures[0].source.slice(PNG_PREFIX.length), "base64");
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

  const lumaAt = (index: number) => LUMA.reduce((sum, weight, channel) => sum + weight * data[index + channel], 0);
  const painted = materialsOf(tokens).map(([prefix, color]) => {
    const pixels = model.elements
      .filter(({ name }) => name.startsWith(prefix))
      .flatMap(({ faces }) => Object.values(faces))
      .flatMap(({ uv: [u1, v1, u2, v2] }) => {
        const found: number[] = [];

        for (let y = Math.min(v1, v2); y < Math.max(v1, v2); y += 1) {
          for (let x = Math.min(u1, u2); x < Math.max(u1, u2); x += 1) found.push((y * info.width + x) * CHANNELS);
        }

        return found;
      });

    if (pixels.length === 0) throw new Error(`No ${prefix} cube in ${THEME_MODEL}`);

    const mean = pixels.reduce((sum, index) => sum + lumaAt(index), 0) / pixels.length;

    return pixels.map((index) => ({
      index,
      color,
      ratio: lumaAt(index) / mean
    }));
  });

  for (const { index, color, ratio } of painted.flat()) {
    const shaded =
      ratio > 1
        ? towardsWhite(color, Math.min(1, (ratio - 1) * HIGHLIGHT))
        : color.map((value) => value * ratio);

    shaded.forEach((value, channel) => {
      data[index + channel] = Math.round(value);
    });
  }

  const result = await sharp(data, { raw: info }).png().toBuffer();

  return `${PNG_PREFIX}${result.toString("base64")}`;
};

export const objectModel = (id: string): string => readFileSync(join(MODELS, "previews", `${id}.bbmodel`), "utf-8");

export const themeModel = async (tokens: ThemeTokens): Promise<string> => {
  const model: Model = JSON.parse(readFileSync(join(MODELS, THEME_MODEL), "utf-8"));
  const source = await recolour(model, tokens);

  return JSON.stringify({
    ...model,
    textures: [{ ...model.textures[0], source }]
  });
};

export const objectPackage = (model: string): CosmeticPackage =>
  cosmeticPackageSchema.parse({
    manifest: {
      id: OBJECT_ID,
      type: "cosmetic",
      slot: "companion",
      library: 1
    },
    files: {
      "script.js": script,
      [MODEL_PATH]: model
    }
  });