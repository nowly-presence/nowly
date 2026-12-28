import { MINUTE_MS } from "@/middleware/rate-limit";
import { serverEnv } from "@nowly/env/server";
import { getPresenceListData } from "./presence.repository";

// The catalog is large and read on every library visit; writes invalidate it
// immediately, and this TTL only refreshes install, activity and like counts.
const LIST_TTL_MS = MINUTE_MS;
let listCache:
  | {
      expiresAt: number;
      data: ReturnType<typeof getPresenceListData>;
    }
  | undefined;

export const cachedPresenceList = () => {
  if (!listCache || listCache.expiresAt <= Date.now()) {
    const data = getPresenceListData();
    listCache = {
      expiresAt: Date.now() + LIST_TTL_MS,
      data
    };
    data.catch(() => (listCache = undefined));
  }

  return listCache.data;
};

export const invalidatePresenceCatalog = (): void => {
  listCache = undefined;
};

const notifySite = async (): Promise<void> => {
  const secret = serverEnv.PRESENCE_REVALIDATE_SECRET;

  if (!secret) return;

  const url = `${serverEnv.FRONTEND_URL.replace(/\/$/, "")}/api/revalidate/presences`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(3_000)
    });

    if (!response.ok) console.warn(`Site presence revalidation failed: ${response.status}`);
  } catch (error) {
    console.warn("Site presence revalidation failed", error);
  }
};

/** Drops the cached list and tells the website to revalidate its own cache. */
export const refreshPresenceCatalog = async (): Promise<void> => {
  invalidatePresenceCatalog();
  await notifySite();
};