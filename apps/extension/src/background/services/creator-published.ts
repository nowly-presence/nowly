import { getEffectiveApiUrl } from "@/background/services/api-state";
import { getAccount } from "@/background/storage/account.store";
import { parsePublishedCreatorPresence, type PublishedCreatorPresence } from "@/shared/creator/submission-types";
import { overlayPublishedMetadata } from "@/shared/creator/published-metadata";
import { CDN_BASE_URL } from "@/shared/constants";
import { assetUrl } from "@/shared/presence-assets";
import { updateDraft } from "@nowly/presence-creator/creator-draft";
import type { PublishedPresenceError, PublishedPresenceResult } from "@nowly/presence-creator/creator-submission";

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;
const BASE64_CHUNK = 0x8000;
const IMAGE_KINDS = ["thumbnail", "logo", "icon"] as const;

type Fetched = {
  ok: true;
  published: PublishedCreatorPresence;
} | {
  ok: false;
  error: PublishedPresenceError;
};

const errorFor = (status: number, body: unknown): PublishedPresenceError => {
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return "UNAUTHORIZED";
  if (status === HTTP_NOT_FOUND) return "NOT_FOUND";

  const code = body && typeof body === "object" && "error" in body ? body.error : null;
  return code === "CODE_CHANGED" ? "CODE_CHANGED" : "UNAVAILABLE";
};

const fetchPublished = async (path: string): Promise<Fetched> => {
  const account = await getAccount();

  if (!account) return {
    ok: false,
    error: "UNAUTHORIZED"
  };

  try {
    const response = await fetch(`${getEffectiveApiUrl()}/creator-presences/${path}`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${account.token}` }
    });

    const body: unknown = await response.json().catch(() => null);

    if (!response.ok) return {
      ok: false,
      error: errorFor(response.status, body)
    };

    const published = parsePublishedCreatorPresence(body);
    return published ? { ok: true, published } : { ok: false, error: "UNAVAILABLE" };
  } catch {
    return {
      ok: false,
      error: "NETWORK"
    };
  }
};

const toBase64 = (bytes: Uint8Array): string => {
  let binary = "";

  for (let index = 0; index < bytes.length; index += BASE64_CHUNK) binary += String.fromCharCode(...bytes.subarray(index, index + BASE64_CHUNK));

  return btoa(binary);
};

const fetchImage = async (slug: string, kind: (typeof IMAGE_KINDS)[number]): Promise<string | undefined> => {
  try {
    const response = await fetch(assetUrl(slug, kind), { cache: "no-store" });

    if (!response.ok) return undefined;

    const type = response.headers.get("Content-Type")?.split(";")[0] || (kind === "thumbnail" ? "image/jpeg" : "image/png");
    return `data:${type};base64,${toBase64(new Uint8Array(await response.arrayBuffer()))}`;
    const fetchPublishedMetadata = async (slug: string): Promise<unknown> => {
      try {
        const response = await fetch(`${CDN_BASE_URL.replace(/\/+$/, "")}/presences/${encodeURIComponent(slug)}/metadata.json`, { cache: "no-store" });
        return response.ok ? await response.json() : null;
      } catch {
        return null;
      }
    };
  } catch {
    return undefined;
  }
};

export const probePublishedPresence = async (slug: string): Promise<number | null> => {
  const result = await fetchPublished(encodeURIComponent(slug));
  return result.ok ? result.published.revision : null;
};

export const loadPublishedPresence = async (slug: string): Promise<PublishedPresenceResult> => {
  const result = await fetchPublished(`${encodeURIComponent(slug)}/draft`);

  if (!result.ok) return result;

  const [metadata, thumbnail, logo, icon] = await Promise.all([
    fetchPublishedMetadata(slug),
    ...IMAGE_KINDS.map((kind) => fetchImage(slug, kind))
  ]);

  if (!thumbnail || !logo || !icon) return {
    ok: false,
    error: "UNAVAILABLE"
  };

  const { definition, revision } = result.published;
  return {
    ok: true,
    revision,
    draft: updateDraft(overlayPublishedMetadata(definition, metadata), revision, {
      thumbnail,
      logo,
      icon,
      iconTransparent: true,
      thumbnailRightsConfirmed: true
    })
  };
};