import type { AppEnv } from "@/context";
import { accountOf, requireExtensionToken, resolveAccount } from "@/features/account/extension-token.middleware";
import { requireSecretOrCapability } from "@/features/admin/admin.middleware";
import { getUserRole } from "@/features/admin/roles.service";
import { hasCapability } from "@nowly/shared/roles";
import { limitBody } from "@/middleware/body-limit";
import { MINUTE_MS, rateLimit } from "@/middleware/rate-limit";
import { hasDatabase } from "@/db/client";
import { jsonBody } from "@/shared/request-body";
import { COSMETIC_PACKAGE_MAX_BYTES } from "@nowly/shared/cosmetic-packages";
import { clampUtcOffset, DEFAULT_OFFER_TIME_ZONE, dayIn, MAX_RECEIPTS, offerKeySchema, offerKeysQuerySchema, type ClaimError } from "@nowly/shared/cosmetic-offers";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { clientVersion } from "@/features/cosmetics/client-version";
import { readCosmeticPackage, servesLocalCosmetics, STORAGE_KEY, hasCosmeticStorage } from "@/features/cosmetics/cosmetic-storage";
import { deleteOffer, ItemPatchSchema, ItemUploadSchema, listAdminItems, listAdminOffers, OfferInputSchema, patchItem, putOffers, readItemPackage, uploadItem } from "@/features/cosmetics/cosmetics-admin.service";
import { claimOffer, currentOffers, importReceipts, listLocker, offerStates } from "@/features/cosmetics/cosmetics.service";

const ClaimBodySchema = z.strictObject({
  key: offerKeySchema,
  receipts: z.array(z.string().max(600)).max(MAX_RECEIPTS).default([]),
  utcOffset: z.number().int().min(-1440).max(1440).default(0)
});
const ReceiptsBodySchema = z.strictObject({ receipts: z.array(z.string().max(600)).min(1).max(MAX_RECEIPTS) });
const OffersBodySchema = z.strictObject({ offers: z.array(OfferInputSchema).min(1).max(64) });

const CLAIM_STATUS: Record<ClaimError, 401 | 403 | 404 | 410> = {
  UNKNOWN_OFFER: 404,
  NOT_OPEN: 403,
  SIGN_IN_REQUIRED: 401,
  CONDITION_NOT_MET: 403,
  RETIRED: 410
};

const UPLOAD_BODY_LIMIT = COSMETIC_PACKAGE_MAX_BYTES + 512 * 1024;

const clock = (): Date => (process.env.NODE_ENV !== "production" && process.env.COSMETICS_NOW ? new Date(process.env.COSMETICS_NOW) : new Date());

const offsetOf = (c: Context): number => clampUtcOffset(Number(c.req.query("offset")));

const noDatabase = (c: Context) => c.json({ error: "DATABASE_UNAVAILABLE" }, 503);

const claimantOf = async (c: Context): Promise<{
  userId: string | null;
  staff: boolean;
} | null> => {
  if (!c.req.header("authorization")) return {
    userId: null,
    staff: false
  };

  const account = await resolveAccount(c);

  if (!account) return null;

  const userId = account.tokenId && !account.scopes.includes("sync") ? null : account.userId;
  return {
    userId,
    staff: userId !== null && hasCapability(await getUserRole(userId), "cosmetics")
  };
};

export const cosmeticsRoutes = new Hono<AppEnv>()
  .use(clientVersion)
  .get(
    "/offers",
    rateLimit({
      name: "cosmetic-offers",
      max: 60,
      windowMs: MINUTE_MS
    }),
    async (c) => {
      if (!hasDatabase()) return noDatabase(c);

      const keys = offerKeysQuerySchema.safeParse((c.req.query("keys") ?? "").split(",").filter(Boolean));

      if (!keys.success) return c.json({ error: "INVALID_KEYS" }, 400);

      const now = clock();
      c.header("Cache-Control", "no-store");
      return c.json({
        serverDay: dayIn(DEFAULT_OFFER_TIME_ZONE, now, offsetOf(c)),
        offers: await offerStates(keys.data, now, offsetOf(c))
      });
    }
  )
  .get(
    "/current",
    rateLimit({
      name: "cosmetic-current",
      max: 60,
      windowMs: MINUTE_MS
    }),
    async (c) => {
      if (!hasDatabase()) return noDatabase(c);

      const claimant = await claimantOf(c);

      const now = clock();
      c.header("Cache-Control", "no-store");
      return c.json({
        serverDay: dayIn(DEFAULT_OFFER_TIME_ZONE, now, offsetOf(c)),
        ...(await currentOffers(now, claimant?.staff === true, offsetOf(c)))
      });
    }
  )
  .post(
    "/claims",
    rateLimit({
      name: "cosmetic-claims",
      max: 30,
      windowMs: MINUTE_MS
    }),
    async (c) => {
      if (!hasDatabase()) return noDatabase(c);

      const body = ClaimBodySchema.safeParse(await jsonBody(c));

      if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

      const claimant = await claimantOf(c);

      if (!claimant) return c.json({ error: "UNAUTHORIZED" }, 401);

      const result = await claimOffer({
        key: body.data.key,
        userId: claimant.userId,
        staff: claimant.staff,
        receipts: body.data.receipts,
        now: clock(),
        utcOffset: clampUtcOffset(body.data.utcOffset)
      });

      if (!result.ok) return c.json({ error: result.error }, CLAIM_STATUS[result.error]);

      const { ok: _ok, ...claim } = result;
      return c.json(claim);
    }
  )
  .get("/locker", requireExtensionToken("sync"), async (c) => {
    c.header("Cache-Control", "no-store");
    return c.json({ claims: await listLocker(accountOf(c).userId) });
  })
  .post(
    "/locker/receipts",
    rateLimit({
      name: "cosmetic-receipts",
      max: 10,
      windowMs: MINUTE_MS
    }),
    requireExtensionToken("sync"),
    async (c) => {
      const body = ReceiptsBodySchema.safeParse(await jsonBody(c));

      if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

      const imported = await importReceipts(accountOf(c).userId, body.data.receipts);
      return c.json({
        imported,
        claims: await listLocker(accountOf(c).userId)
      });
    }
  )
  .get("/local/*", async (c) => {
    const key = c.req.path.replace(/^.*\/cosmetics\/local\//, "");

    if (!servesLocalCosmetics() || !STORAGE_KEY.test(key)) return c.json({ error: "NOT_FOUND" }, 404);

    const body = await readCosmeticPackage(key);

    if (body === null) return c.json({ error: "NOT_FOUND" }, 404);

    c.header("Access-Control-Allow-Origin", "*");
    return c.body(body, 200, { "Content-Type": "application/json" });
  });

const notFound = (c: Context) => c.json({ error: "NOT_FOUND" }, 404);

export const cosmeticsAdminRoutes = new Hono<AppEnv>()
  .use(
    rateLimit({
      name: "cosmetics-admin",
      max: 120,
      windowMs: MINUTE_MS
    })
  )
  .use(requireSecretOrCapability("cosmetics"))
  .use(async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  })
  .get("/items", async (c) =>
    c.json({
      items: await listAdminItems(),
      storage: hasCosmeticStorage()
    })
  )
  .post("/items", limitBody(UPLOAD_BODY_LIMIT), async (c) => {
    if (!hasCosmeticStorage()) return c.json({ error: "STORAGE_UNAVAILABLE" }, 503);

    const body = ItemUploadSchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json(
      {
        error: "INVALID_PACKAGE",
        issues: body.error.issues.slice(0, 5).map(({ path, message }) => ({
          path: path.join("."),
          message
        }))
      },
      400
    );

    return c.json(await uploadItem(c.get("actor"), body.data), 201);
  })
  .patch("/items/:id", async (c) => {
    const body = ItemPatchSchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

    const item = await patchItem(c.get("actor"), c.req.param("id"), body.data);
    return item ? c.json({ ok: true }) : notFound(c);
  })
  .get("/items/:id/package", async (c) => {
    const body = await readItemPackage(c.req.param("id"));
    return body === null ? notFound(c) : c.body(body, 200, { "Content-Type": "application/json" });
  })
  .get("/offers", async (c) => c.json({ offers: await listAdminOffers() }))
  .put("/offers", async (c) => {
    const body = OffersBodySchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json(
      {
        error: "INVALID_OFFER",
        issues: body.error.issues.slice(0, 5).map(({ path, message }) => ({
          path: path.join("."),
          message
        }))
      },
      400
    );

    const result = await putOffers(c.get("actor"), body.data.offers);
    return result.ok
      ? c.json({ offers: result.offers })
      : c.json(
          {
            error: result.error,
            key: result.key
          },
          400
        );
  })
  .delete("/offers/:key", async (c) => {
    const result = await deleteOffer(c.get("actor"), c.req.param("key"));

    if (result === "HAS_CLAIMS") return c.json({ error: "HAS_CLAIMS" }, 409);

    return result === "deleted" ? c.json({ ok: true }) : notFound(c);
  });