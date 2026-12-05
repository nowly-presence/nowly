import { canonicalJson } from "@nowly/shared";
import { claimResponseSchema, cosmeticSignedPayload, currentOffersResponseSchema, lockerResponseSchema, offerStatesResponseSchema, type ClaimError, type CosmeticItem, type OfferState } from "@nowly/shared/cosmetic-offers";
import { COSMETIC_PACKAGE_MAX_BYTES, cosmeticPackageSchema, type CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { addRuntimeLog } from "@/background/runtime-logs";
import { getEffectiveApiUrl } from "@/background/services/api-state";
import { sha256Base64Url, verifySignedPayload } from "@/background/services/release-security";
import { trackAdventDoor, trackRedeem } from "@/background/services/cosmetic-telemetry";
import { getAccount } from "@/background/storage/account.store";
import { PACKAGES_KEY } from "@/lib/cosmetics/equipped-packages";
import { addOwned, isPackageCurrent, DECORS_KEY, GIFTS_KEY, LOCKER_KEY, mergeServerLocker, ownedItems, parseLocker, receiptsOf, type CosmeticGift, type CosmeticLocker } from "@/shared/cosmetic-locker";

export type CosmeticClaimOutcome = {
  ok: true;
  item: CosmeticItem;
  alreadyOwned: boolean;
} | {
  ok: false;
  error: ClaimError | "NETWORK" | "INVALID_PACKAGE" | "UNAUTHORIZED";
};

export type RedeemOutcome = {
  ok: true;
  items: {
    item: CosmeticItem;
    alreadyOwned: boolean;
  }[];
} | {
  ok: false;
  error: "INVALID_CODE" | "RATE_LIMITED" | "UNAUTHORIZED" | "UNAVAILABLE" | "NETWORK" | "INVALID_PACKAGE";
};

export type OfferStates = {
  ok: true;
  states: Record<string, OfferState>;
} | {
  ok: false;
};

const REQUEST_TIMEOUT_MS = 15_000;
const CLAIM_ERRORS: readonly string[] = ["UNKNOWN_OFFER", "NOT_OPEN", "SIGN_IN_REQUIRED", "CONDITION_NOT_MET", "RETIRED"];

const utcOffset = (): number => -new Date().getTimezoneOffset();

const accountToken = async (): Promise<string | null> => {
  const account = await getAccount();
  return account && account.expiresAt > Date.now() && account.scopes.includes("sync") ? account.token : null;
};

const call = async (path: string, init: RequestInit = {}, token: string | null = null): Promise<Response | null> => {
  try {
    return await fetch(`${getEffectiveApiUrl()}${path}`, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }
    });
  } catch (error) {
    addRuntimeLog("warn", "api", "Cosmetics request failed", { error: error instanceof Error ? error.message : String(error) });
    return null;
  }
};

const readLocker = async (): Promise<CosmeticLocker> => parseLocker((await chrome.storage.local.get(LOCKER_KEY))[LOCKER_KEY]);

const writeLocker = (locker: CosmeticLocker) => chrome.storage.local.set({ [LOCKER_KEY]: locker });

const VERSIONS_KEY = "cosmeticPackageVersions";
const HASHES_KEY = "cosmeticPackageHashes";

const recordOf = (value: unknown): Record<string, unknown> => (typeof value === "object" && value !== null && !Array.isArray(value) ? { ...value } : {});

export const downloadPackage = async (item: CosmeticItem): Promise<CosmeticPackage | null> => {
  let body: string;

  try {
    const response = await fetch(item.package.url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

    if (!response.ok) return null;

    body = await response.text();
  } catch {
    return null;
  }

  if (body.length > COSMETIC_PACKAGE_MAX_BYTES * 2) return null;

  const sha256 = await sha256Base64Url(body);

  if (sha256 !== item.package.sha256) return null;

  const payload = canonicalJson(
    cosmeticSignedPayload({
      id: item.id,
      slug: item.slug,
      version: item.version,
      sha256,
      signedAt: item.package.signedAt
    })
  );

  if (!(await verifySignedPayload(payload, item.package.signature))) return null;

  try {
    const parsed = cosmeticPackageSchema.safeParse(JSON.parse(body));
    return parsed.success && parsed.data.manifest.id === item.slug ? parsed.data : null;
  } catch {
    return null;
  }
};

export const installItems = async (items: CosmeticItem[]): Promise<CosmeticItem[]> => {
  const current = await chrome.storage.local.get([PACKAGES_KEY, VERSIONS_KEY, HASHES_KEY]);

  const stored = recordOf(current[PACKAGES_KEY]);
  const versions = recordOf(current[VERSIONS_KEY]);
  const hashes = recordOf(current[HASHES_KEY]);
  const installed: CosmeticItem[] = [];

  for (const item of items) {
    if (
      isPackageCurrent(item, {
        installed: stored[item.slug] !== undefined,
        version: versions[item.slug],
        sha256: hashes[item.slug]
      })
    ) {
      installed.push(item);
      continue;
    }

    const pack = await downloadPackage(item);

    if (!pack) {
      addRuntimeLog("warn", "api", "Cosmetic package rejected", { slug: item.slug });
      continue;
    }

    stored[item.slug] = pack;
    versions[item.slug] = item.version;
    hashes[item.slug] = item.package.sha256;
    installed.push(item);
  }

  await chrome.storage.local.set({
    [PACKAGES_KEY]: stored,
    [VERSIONS_KEY]: versions,
    [HASHES_KEY]: hashes
  });
  return installed;
};

export const fetchOfferStates = async (keys: string[]): Promise<OfferStates> => {
  if (keys.length === 0) return {
    ok: true,
    states: {}
  };

  const response = await call(`/cosmetics/offers?keys=${keys.map(encodeURIComponent).join(",")}&offset=${utcOffset()}`);

  if (!response?.ok) return {
    ok: false
  };

  const parsed = offerStatesResponseSchema.safeParse(await response.json().catch(() => null));
  return parsed.success ? { ok: true, states: Object.fromEntries(parsed.data.offers.map(({ key, state }) => [key, state])) } : { ok: false };
};

export const claimCosmetic = async (key: string): Promise<CosmeticClaimOutcome> => {
  const locker = await readLocker();

  const token = await accountToken();

  const response = await call(
    "/cosmetics/claims",
    {
      method: "POST",
      body: JSON.stringify({
        key,
        receipts: receiptsOf(locker).slice(-200),
        utcOffset: utcOffset()
      })
    },
    token
  );

  if (!response) return {
    ok: false,
    error: "NETWORK"
  };

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error = typeof body === "object" && body !== null && "error" in body ? String(body.error) : "";

    if (error === "UNAUTHORIZED") return {
      ok: false,
      error: "UNAUTHORIZED"
    };

    return CLAIM_ERRORS.includes(error) ? { ok: false, error: error as ClaimError } : { ok: false, error: "NETWORK" };
  }

  const claim = claimResponseSchema.safeParse(body);

  if (!claim.success) return {
    ok: false,
    error: "NETWORK"
  };

  if ((await installItems([claim.data.item])).length === 0) return {
    ok: false,
    error: "INVALID_PACKAGE"
  };

  await writeLocker(
    addOwned(await readLocker(), {
      key,
      item: claim.data.item,
      receipt: claim.data.receipt,
      claimedAt: new Date().toISOString()
    })
  );
  if (!claim.data.alreadyOwned) trackAdventDoor(key);
  return {
    ok: true,
    item: claim.data.item,
    alreadyOwned: claim.data.alreadyOwned
  };
};

const REDEEM_STATUS_ERRORS: Record<
  number,
  Extract<
    RedeemOutcome,
    {
      ok: false;
    }
  >["error"]
> = {
  401: "UNAUTHORIZED",
  429: "RATE_LIMITED",
  503: "UNAVAILABLE"
};

export const redeemCode = async (code: string): Promise<RedeemOutcome> => {
  const token = await accountToken();

  if (!token) return {
    ok: false,
    error: "UNAUTHORIZED"
  };

  const response = await call(
    "/cosmetics/redeem",
    {
      method: "POST",
      body: JSON.stringify({ code })
    },
    token
  );

  if (!response) return {
    ok: false,
    error: "NETWORK"
  };

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const failed = typeof body === "object" && body !== null && "error" in body && body.error === "INVALID_CODE";

    return {
      ok: false,
      error: REDEEM_STATUS_ERRORS[response.status] ?? (response.status === 400 && failed ? "INVALID_CODE" : "NETWORK")
    };
  }

  const entries = typeof body === "object" && body !== null && "items" in body && Array.isArray(body.items) ? body.items : [];
  const parsed = entries.map((entry) =>
    claimResponseSchema
      .pick({
        item: true,
        alreadyOwned: true
      })
      .safeParse(entry)
  );
  const items = parsed.flatMap((entry) => (entry.success ? [entry.data] : []));

  if (items.length === 0 || items.length !== parsed.length) return {
    ok: false,
    error: "NETWORK"
  };

  const installed = await installItems(items.map(({ item }) => item));

  if (installed.length === 0) return {
    ok: false,
    error: "INVALID_PACKAGE"
  };

  const claimedAt = new Date().toISOString();
  const locker = installed.reduce(
    (current, item) =>
      addOwned(current, {
        key: `redeem-${item.id}`,
        item,
        receipt: null,
        claimedAt
      }),
    await readLocker()
  );
  await writeLocker(locker);
  void trackRedeem(code);
  return {
    ok: true,
    items: items.filter(({ item }) => installed.some((entry) => entry.slug === item.slug))
  };
};

export const refreshCurrentOffers = async (): Promise<{
  gifts: CosmeticGift[];
}> => {
  const response = await call(`/cosmetics/current?offset=${utcOffset()}`, {}, await accountToken());

  const parsed = currentOffersResponseSchema.safeParse(response?.ok ? await response.json().catch(() => null) : null);

  if (!parsed.success) {
    const stored: unknown = (await chrome.storage.local.get(GIFTS_KEY))[GIFTS_KEY];
    return {
      gifts: Array.isArray(stored) ? (stored as CosmeticGift[]) : []
    };
  }

  const decors = await installItems(parsed.data.decors.map(({ item }) => item));
  const gifts = parsed.data.gifts.map(({ key, title }) => ({ key, title }));
  await chrome.storage.local.set({
    [DECORS_KEY]: decors.map(({ slug }) => slug),
    [GIFTS_KEY]: gifts
  });
  return { gifts };
};

export const syncCosmeticLocker = async (): Promise<{
  ok: boolean;
}> => {
  const token = await accountToken();

  if (!token) return {
    ok: false
  };

  const receipts = receiptsOf(await readLocker());
  const response = receipts.length
    ? await call(
        "/cosmetics/locker/receipts",
        {
          method: "POST",
          body: JSON.stringify({ receipts: receipts.slice(-200) })
        },
        token
      )
    : await call("/cosmetics/locker", {}, token);
  const parsed = lockerResponseSchema.safeParse(response?.ok ? await response.json().catch(() => null) : null);

  if (!parsed.success) return {
    ok: false
  };

  const locker = mergeServerLocker(await readLocker(), parsed.data.claims);
  await installItems(ownedItems(locker));
  await writeLocker(locker);
  return {
    ok: true
  };
};