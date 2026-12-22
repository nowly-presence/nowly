import { ASSET_SPECS, type CreatorAssetKind } from "@/shared/creator/asset-specs";

const MAX_FILE_BYTES = 12 * 1024 * 1024;
const JPEG_QUALITY = 0.85;
const ALPHA_OPAQUE = 250;
const FETCH_TIMEOUT_MS = 15000;
const READABLE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export type FittedAsset = {
  dataUrl: string;
  transparent: boolean;
};

const hasTransparentEdge = (context: OffscreenCanvasRenderingContext2D, width: number, height: number): boolean => {
  const { data } = context.getImageData(0, 0, width, height);
  const alphaAt = (x: number, y: number) => data[(y * width + x) * 4 + 3];

  for (let x = 0; x < width; x++) if (alphaAt(x, 0) < ALPHA_OPAQUE || alphaAt(x, height - 1) < ALPHA_OPAQUE) return true;

  for (let y = 0; y < height; y++) if (alphaAt(0, y) < ALPHA_OPAQUE || alphaAt(width - 1, y) < ALPHA_OPAQUE) return true;

  return false;
};

const toDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not encode the image."));
    reader.readAsDataURL(blob);
  });

export const fitAsset = async (url: string, kind: CreatorAssetKind): Promise<FittedAsset> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });

  if (!response.ok) throw new Error(`The image address answered ${response.status}.`);

  const blob = await response.blob();

  if (blob.size > MAX_FILE_BYTES) throw new Error("The image is larger than 12 MB.");

  if (!READABLE_TYPES.includes(blob.type)) throw new Error(`Unsupported image type "${blob.type || "unknown"}": use png, jpeg or webp.`);

  const bitmap = await createImageBitmap(blob);

  const spec = ASSET_SPECS[kind];
  const canvas = new OffscreenCanvas(spec.width, spec.height);
  const context = canvas.getContext("2d");

  if (!context) throw new Error("Could not draw the image.");

  const scale =
    spec.fit === "cover"
      ? Math.max(spec.width / bitmap.width, spec.height / bitmap.height)
      : Math.min(spec.width / bitmap.width, spec.height / bitmap.height);
  const drawWidth = bitmap.width * scale;
  const drawHeight = bitmap.height * scale;

  if (spec.type === "image/jpeg") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, spec.width, spec.height);
  }

  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, (spec.width - drawWidth) / 2, (spec.height - drawHeight) / 2, drawWidth, drawHeight);
  bitmap.close();

  const output = await canvas.convertToBlob({
    type: spec.type,
    quality: JPEG_QUALITY
  });
  return {
    dataUrl: await toDataUrl(output),
    transparent: spec.type === "image/png" && hasTransparentEdge(context, spec.width, spec.height)
  };
};