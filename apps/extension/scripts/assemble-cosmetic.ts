import { existsSync, readdirSync, readFileSync } from "fs";
import { extname, join } from "path";
import { build } from "vite";
import { cosmeticPackageSchema, type CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { alias } from "./config";
import { MANIFEST_FILES, readCosmeticSource } from "./cosmetic-source";

const IMAGE_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp"
};

const foldersIn = (directory: string): string[] =>
  existsSync(directory)
    ? readdirSync(directory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => join(directory, entry.name))
    : [];

export const findCosmetics = (root: string): string[] =>
  foldersIn(root)
    .flatMap(foldersIn)
    .filter((folder) => MANIFEST_FILES.some((name) => existsSync(join(folder, name))))
    .sort();

const bundle = async (entry: string): Promise<string> => {
  const result = await build({
    configFile: false,
    logLevel: "silent",
    resolve: { alias },
    build: {
      write: false,
      minify: true,
      lib: {
        entry,
        formats: ["iife"],
        name: "nowlyCosmeticBundle",
        fileName: () => "script.js"
      }
    }
  });

  const outputs = Array.isArray(result) ? result : [result];
  const code = outputs.flatMap((item) => ("output" in item ? [item.output[0].code] : [])).at(0);

  if (code === undefined) throw new Error(`No script produced for ${entry}`);

  return code;
};

const asDataUrl = (path: string): string => {
  const type = IMAGE_TYPES[extname(path)];

  if (!type) throw new Error(`Unsupported asset ${path}`);

  return `data:${type};base64,${readFileSync(path).toString("base64")}`;
};

const filesOf = (directory: string, folder: string, read: (path: string) => string): [string, string][] => {
  const source = join(directory, folder);
  return existsSync(source)
    ? readdirSync(source).map((name) => [
        `${folder}/${name}`,
        read(join(source, name))
      ])
    : [];
};

export const assembleCosmetic = async (directory: string): Promise<CosmeticPackage> => {
  const at = (path: string) => join(directory, path);
  const { manifest } = readCosmeticSource(directory);
  const files = Object.fromEntries([...filesOf(directory, "models", (path) => readFileSync(path, "utf-8")), ...filesOf(directory, "assets", asDataUrl)]);

  if (existsSync(at("style.css"))) files["style.css"] = readFileSync(at("style.css"), "utf-8");
  if (existsSync(at("script.ts"))) files["script.js"] = await bundle(at("script.ts"));
  if (existsSync(at("preview.png"))) files["preview.png"] = asDataUrl(at("preview.png"));

  return cosmeticPackageSchema.parse({ manifest, files });
};