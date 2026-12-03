import { cosmeticPackageSchema, type CosmeticPackage } from "@nowly/shared/cosmetic-packages";

export type PackageReading = {
  ok: true;
  package: CosmeticPackage;
} | {
  ok: false;
  error: "UNREADABLE" | "NEEDS_BUILD" | "INVALID";
  detail?: string;
};

export const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp"
};

export const dataUrl = async (file: File, type: string) => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";

  for (const byte of bytes) binary += String.fromCharCode(byte);

  return `data:${type};base64,${btoa(binary)}`;
};

const relativePath = (file: File) => {
  const path = (file.webkitRelativePath || file.name).replaceAll("\\", "/");
  const parts = path.split("/");
  return parts.length > 1 ? parts.slice(1).join("/") : path;
};

const validate = (value: unknown): PackageReading => {
  const parsed = cosmeticPackageSchema.safeParse(value);
  return parsed.success
    ? { ok: true, package: parsed.data }
    : {
        ok: false,
        error: "INVALID",
        detail: parsed.error.issues
          .slice(0, 3)
          .map(({ path, message }) => `${path.join(".")}: ${message}`)
          .join(" ; ")
      };
};

export const readPackageFiles = async (files: File[]): Promise<PackageReading> => {
  if (files.length === 1 && files[0].name.endsWith(".json") && files[0].name !== "cosmetic.json") {
    try {
      return validate(JSON.parse(await files[0].text()));
    } catch {
      return {
        ok: false,
        error: "UNREADABLE"
      };
    }
  }

  const byPath = new Map(
    files.map((file) => [
      relativePath(file),
      file
    ])
  );
  const manifestFile = byPath.get("cosmetic.json");

  if (!manifestFile) return {
    ok: false,
    error: "UNREADABLE"
  };

  if (byPath.has("script.ts") && !byPath.has("script.js")) return {
    ok: false,
    error: "NEEDS_BUILD"
  };

  const contents: Record<string, string> = {};

  for (const [path, file] of byPath) {
    const extension = path.split(".").pop()?.toLowerCase() ?? "";

    if (path === "style.css" || path === "script.js" || path.startsWith("models/")) contents[path] = await file.text();
    else if ((path === "preview.png" || path.startsWith("assets/")) && IMAGE_TYPES[extension]) contents[path] = await dataUrl(file, IMAGE_TYPES[extension]);
  }

  try {
    return validate({
      manifest: JSON.parse(await manifestFile.text()),
      files: contents
    });
  } catch {
    return {
      ok: false,
      error: "UNREADABLE"
    };
  }
};