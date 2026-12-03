import { z } from "zod";
import { jsonByteLength } from "./sync";

export const COSMETIC_LIBRARY_VERSION = 1;
export const COSMETIC_PACKAGE_MAX_BYTES = 2 * 1024 * 1024;
export const COSMETIC_HOOKS = ["header", "logo", "dock", "card", "artwork", "switch", "button", "stage-back", "calendar"] as const;
export const COSMETIC_PACKAGE_SLOTS = ["theme", "companion", "ambience", "style"] as const;

export type CosmeticHook = (typeof COSMETIC_HOOKS)[number];

const FILE_PATH = /^(style\.css|script\.js|preview\.png|(models|assets)\/[a-z0-9._-]+)$/;
const URL_CALL = /url\(\s*["']?\s*/gi;
const FORBIDDEN_CSS = /@import|@namespace|image-set\(|image\(|src\(|element\(|cross-fade\(/i;
const IMAGE_DATA = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;

export const COSMETIC_FILTERS = ["#cos-neon"] as const;

const isAllowedTarget = (target: string) =>
  target.startsWith("assets/") || COSMETIC_FILTERS.some((filter) => target.startsWith(filter) && /^["')\s]/.test(target.slice(filter.length)));

export const isSafeCosmeticCss = (css: string): boolean =>
  !css.includes("\\") && !FORBIDDEN_CSS.test(css) && css.split(URL_CALL).slice(1).every(isAllowedTarget);

const isImageFile = (path: string) => path === "preview.png" || path.startsWith("assets/");

export const isSafeCosmeticFiles = (files: Record<string, string>): boolean =>
  Object.entries(files).every(([path, content]) => !isImageFile(path) || IMAGE_DATA.test(content));

export const COSMETIC_VARIANTS_MAX = 12;

const VARIANT_COLOR = /^#[0-9a-fA-F]{6}$/;
const VARIANT_FILE_PATH = /^(models|assets)\/[a-z0-9._-]+$/;
const VARIANT_VALUE = /^(#[0-9a-fA-F]{3,8}|(rgb|hsl)a?\([0-9 ,.%/]+\))$/;

export const cosmeticVariantSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{1,32}$/),
  name: z.record(z.string(), z.string().min(1).max(60)),
  color: z.string().regex(VARIANT_COLOR),
  variables: z.record(z.string().regex(/^--[a-z0-9-]+$/), z.string().regex(VARIANT_VALUE)).default({}),
  files: z.record(z.string().regex(VARIANT_FILE_PATH), z.string()).optional()
});

export type CosmeticVariant = z.infer<typeof cosmeticVariantSchema>;

export const cosmeticManifestSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9-]{1,64}$/),
    type: z.enum(["cosmetic", "calendar-style", "decor"]),
    slot: z.enum(COSMETIC_PACKAGE_SLOTS).optional(),
    library: z.number().int().min(1),
    layer: z.enum(["back", "front"]).default("front"),
    order: z.number().int().min(0).max(1000).default(500),
    appearance: z.literal("dark").optional(),
    variables: z
      .array(z.string().regex(/^--[a-z0-9-]+$/))
      .max(40)
      .default([]),
    variants: z.array(cosmeticVariantSchema).max(COSMETIC_VARIANTS_MAX).default([])
  })
  .refine((manifest) => manifest.type !== "cosmetic" || manifest.slot !== undefined, {
    path: ["slot"]
  })
  .refine((manifest) => new Set(manifest.variants.map((variant) => variant.id)).size === manifest.variants.length, {
    path: ["variants"],
    message: "Variant ids must be unique"
  });

export const cosmeticPackageSchema = z
  .strictObject({
    manifest: cosmeticManifestSchema,
    files: z.record(z.string().regex(FILE_PATH), z.string())
  })
  .refine((pack) => jsonByteLength(pack) <= COSMETIC_PACKAGE_MAX_BYTES, {
    path: ["files"],
    message: "Package larger than 2 MiB"
  })
  .refine((pack) => isSafeCosmeticCss(pack.files["style.css"] ?? ""), {
    path: ["files", "style.css"],
    message: "Refused CSS: backslash, @import, @namespace, image-set(), image(), src(), element(), cross-fade() or url() outside assets/ and #cos-neon"
  })
  .refine((pack) => isSafeCosmeticFiles(pack.files) && pack.manifest.variants.every(({ files }) => isSafeCosmeticFiles(files ?? {})), {
    path: ["files"],
    message: "Images must be PNG, JPEG or WebP data"
  });

export type CosmeticManifest = z.infer<typeof cosmeticManifestSchema>;
export type CosmeticPackage = z.infer<typeof cosmeticPackageSchema>;

const ASSET_URL = /url\(\s*(["']?)(assets\/[^"')\s]+)\1\s*\)/gi;

export const packageCss = ({ files }: CosmeticPackage): string | null => {
  const css = files["style.css"];

  if (css === undefined) return null;

  if (Array.from(css.matchAll(ASSET_URL)).some(([, , path]) => files[path] === undefined)) return null;

  return css.replace(ASSET_URL, (_, __, path: string) => `url("${files[path]}")`);
};