import { apiFetch as request } from "@/lib/api-client";
import type { CosmeticItem, CosmeticRarity, OfferCondition, OfferKind } from "@nowly/shared/cosmetic-offers";
import type { CosmeticManifest, CosmeticPackage } from "@nowly/shared/cosmetic-packages";

export type AdminCosmeticItem = CosmeticItem & {
  storageKey: string;
  hasPreview: boolean;
  manifest: CosmeticManifest;
  retiredAt: string | null;
  createdAt: string;
  claims: number;
  released: boolean;
};

export type OfferStatus = "draft" | "published" | "closed";

export type AdminOffer = {
  key: string;
  kind: OfferKind;
  status: OfferStatus;
  itemId: string | null;
  opensOn: string;
  closesOn: string | null;
  timeZone: string;
  conditions: OfferCondition[];
  title: Record<string, string>;
  note: string;
  claims: number;
};

export type OfferInput = Omit<AdminOffer, "claims">;

export const offerInputOf = ({ key, kind, status, itemId, opensOn, closesOn, timeZone, conditions, title, note }: AdminOffer): OfferInput => ({
  key,
  kind,
  status,
  itemId,
  opensOn,
  closesOn,
  timeZone,
  conditions,
  title,
  note
});

export type ApiFailure = {
  error: string;
  issues?: {
    path: string;
    message: string;
  }[];
  key?: string;
};

const read = async <T>(response: Response): Promise<T> => {
  const body: unknown = await response.json().catch(() => ({ error: `HTTP_${response.status}` }));

  if (!response.ok) throw body as ApiFailure;

  return body as T;
};

export const fetchCosmeticItems = async () =>
  read<{
    items: AdminCosmeticItem[];
    storage: boolean;
  }>(await request("/admin/cosmetics/items"));

type UploadInput = {
  package: CosmeticPackage;
  name: string;
  description: string;
  legendary: boolean;
  rarity: CosmeticRarity;
  translate: boolean;
  names?: Record<string, string>;
  descriptions?: Record<string, string>;
};

const upload = async (input: UploadInput) =>
  read<{
    item: AdminCosmeticItem;
    inPlace: boolean;
  }>(
    await request("/admin/cosmetics/items", {
      method: "POST",
      body: JSON.stringify(input)
    })
  );

export const uploadCosmeticItem = async (input: UploadInput) => (await upload(input)).item;

// Re-upload an existing item's package keeping its texts; the server decides in place or version + 1.
export const savedNotice = (
  t: (
    key: string,
    values: {
      version: number;
    }
  ) => string,
  result: {
    item: AdminCosmeticItem;
    inPlace: boolean;
  }
) => t(result.inPlace ? "cosmetics-saved-in-place" : "cosmetics-saved-new-version", { version: result.item.version });

export const replaceCosmeticPackage = (item: AdminCosmeticItem, pack: CosmeticPackage, texts?: {
  name: Record<string, string>;
  description: Record<string, string>;
  legendary: boolean;
  rarity: CosmeticRarity;
}) => {
  const name = texts?.name ?? item.name;
  const description = texts?.description ?? item.description;

  return upload({
    package: pack,
    name: name.en ?? item.slug,
    description: description.en ?? "",
    names: name,
    descriptions: description,
    legendary: texts?.legendary ?? item.legendary,
    rarity: texts?.rarity ?? item.rarity,
    translate: true
  });
};

export const patchCosmeticItem = async (
  id: string,
  patch: {
    retired?: boolean;
    legendary?: boolean;
    rarity?: CosmeticRarity;
    name?: Record<string, string>;
    description?: Record<string, string>;
  }
) =>
  read<{
    ok: true;
  }>(
    await request(`/admin/cosmetics/items/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    })
  );

export const fetchCosmeticPackage = async (id: string) => read<CosmeticPackage>(await request(`/admin/cosmetics/items/${encodeURIComponent(id)}/package`));

export const fetchOffers = async () =>
  (
    await read<{
      offers: AdminOffer[];
    }>(await request("/admin/cosmetics/offers"))
  ).offers;

export const saveOffers = async (offers: OfferInput[]) =>
  (
    await read<{
      offers: AdminOffer[];
    }>(
      await request("/admin/cosmetics/offers", {
        method: "PUT",
        body: JSON.stringify({ offers })
      })
    )
  ).offers;

export const deleteOffer = async (key: string) =>
  read<{
    ok: true;
  }>(await request(`/admin/cosmetics/offers/${encodeURIComponent(key)}`, { method: "DELETE" }));