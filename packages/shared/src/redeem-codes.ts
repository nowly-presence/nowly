import { z } from "zod";

export const REDEEM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const REDEEM_CODE_LENGTH = 16;
export const REDEEM_CODE_MIN_LENGTH = 8;
export const REDEEM_CODE_MAX_LENGTH = 64;
export const REDEEM_CODE_MAX_ITEMS = 50;
export const REDEEM_CODE_MAX_USES = 1_000_000;

/** Uppercase, spaces and dashes removed. The only form that is ever hashed. */
export const normalizeRedeemCode = (value: string): string => value.toUpperCase().replace(/[\s-]/g, "");

/** First 12 hex characters of the SHA-256 of the normalised code: what the extension sends to the statistics instead of the code. */
export const redeemFingerprint = async (code: string): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalizeRedeemCode(code)));

  return [...new Uint8Array(digest).slice(0, 6)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

/** XXXX-XXXX-XXXX-XXXX for display. */
export const formatRedeemCode = (normalized: string): string => normalized.match(/.{1,4}/g)?.join("-") ?? normalized;

const itemIdsSchema = z.array(z.string().min(1).max(64)).min(1).max(REDEEM_CODE_MAX_ITEMS);
const dateSchema = z.iso.datetime({ offset: true });
const customCodeSchema = z
  .string()
  .max(REDEEM_CODE_MAX_LENGTH * 2)
  .transform(normalizeRedeemCode)
  .pipe(
    z
      .string()
      .min(REDEEM_CODE_MIN_LENGTH)
      .max(REDEEM_CODE_MAX_LENGTH)
      .regex(/^[A-Z0-9]+$/)
  );

const fields = {
  label: z.string().trim().max(120),
  maxUses: z.number().int().min(1).max(REDEEM_CODE_MAX_USES).nullable(),
  startsAt: dateSchema.nullable(),
  expiresAt: dateSchema.nullable(),
  itemIds: itemIdsSchema
};

const windowIsValid = ({ startsAt, expiresAt }: { startsAt?: string | null; expiresAt?: string | null }) =>
  !startsAt || !expiresAt || Date.parse(startsAt) < Date.parse(expiresAt);

export const RedeemCodeCreateSchema = z
  .strictObject({
    code: customCodeSchema.optional(),
    label: fields.label.default(""),
    maxUses: fields.maxUses.default(null),
    startsAt: fields.startsAt.default(null),
    expiresAt: fields.expiresAt.default(null),
    itemIds: fields.itemIds
  })
  .refine(windowIsValid, {
    path: ["expiresAt"],
    message: "expiresAt must be after startsAt"
  });

export const RedeemCodeUpdateSchema = z
  .strictObject({
    label: fields.label,
    maxUses: fields.maxUses,
    startsAt: fields.startsAt,
    expiresAt: fields.expiresAt,
    itemIds: fields.itemIds,
    disabled: z.boolean()
  })
  .partial()
  .refine(windowIsValid, {
    path: ["expiresAt"],
    message: "expiresAt must be after startsAt"
  });

export const RedeemBodySchema = z.strictObject({
  code: z
    .string()
    .min(1)
    .max(REDEEM_CODE_MAX_LENGTH * 2)
});

export type RedeemCodeCreate = z.infer<typeof RedeemCodeCreateSchema>;
export type RedeemCodeUpdate = z.infer<typeof RedeemCodeUpdateSchema>;

export type AdminRedeemCode = {
  id: string;
  hint: string;
  /** What the statistics hold instead of the code. Null for codes created before it was kept. */
  fingerprint: string | null;
  label: string;
  maxUses: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  disabledAt: string | null;
  createdBy: string | null;
  createdAt: string;
  items: {
    id: string;
    slug: string;
  }[];
};