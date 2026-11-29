import { apiFetch as request } from "@/lib/api-client";
import type { CosmeticItem, OfferCondition, OfferKind } from "@nowly/shared/cosmetic-offers";
import type { CosmeticManifest, CosmeticPackage } from "@nowly/shared/cosmetic-packages";

export type AdminCosmeticItem = CosmeticItem & {
  storageKey: string;
  hasPreview: boolean;
  manifest: CosmeticManifest;
  retiredAt: string | null;
  createdAt: string;
  claims: number;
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

export const uploadCosmeticItem = async (input: { package: CosmeticPackage; name: string; description: string; legendary: boolean; translate: boolean }) =>
  (
    await read<{
      item: AdminCosmeticItem;
    }>(
      await request("/admin/cosmetics/items", {
        method: "POST",
        body: JSON.stringify(input)
      })
    )
  ).item;

export const patchCosmeticItem = async (
  id: string,
  patch: {
    retired?: boolean;
    legendary?: boolean;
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