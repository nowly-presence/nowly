export type CreatorAssetKind = "thumbnail" | "logo" | "icon";

export type AssetSpec = {
  width: number;
  height: number;
  type: "image/png" | "image/jpeg";
  fit: "cover" | "contain";
};

export const ASSET_SPECS: Record<CreatorAssetKind, AssetSpec> = {
  thumbnail: {
    width: 1920,
    height: 1080,
    type: "image/jpeg",
    fit: "cover"
  },
  logo: {
    width: 300,
    height: 300,
    type: "image/png",
    fit: "cover"
  },
  icon: {
    width: 128,
    height: 128,
    type: "image/png",
    fit: "contain"
  }
};