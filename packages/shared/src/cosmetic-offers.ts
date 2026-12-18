import { z } from "zod";

export const LOCAL_TIME_ZONE = "local";
export const DEFAULT_OFFER_TIME_ZONE = LOCAL_TIME_ZONE;
export const MIN_UTC_OFFSET_MINUTES = -12 * 60;
export const MAX_UTC_OFFSET_MINUTES = 14 * 60;
export const OFFER_KINDS = ["button", "gift", "decor"] as const;
export const OFFER_STATUSES = ["draft", "published", "closed"] as const;
export const CLAIM_ERRORS = ["UNKNOWN_OFFER", "NOT_OPEN", "SIGN_IN_REQUIRED", "CONDITION_NOT_MET", "RETIRED"] as const;
export const MAX_OFFER_KEYS = 64;
export const MAX_RECEIPTS = 200;
export const COSMETIC_RARITIES = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
  "exalted",
  "exotic",
  "transcendent",
  "unique",
  "exclusive"
] as const;

export type CosmeticRarity = (typeof COSMETIC_RARITIES)[number];

export type OfferKind = (typeof OFFER_KINDS)[number];
export type OfferState = "upcoming" | "open" | "closed";
export type ClaimError = (typeof CLAIM_ERRORS)[number];

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const KEY = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

export const offerKeySchema = z.string().regex(KEY);
export const offerDaySchema = z
  .string()
  .regex(DAY)
  .refine((day) => !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && new Date(`${day}T00:00:00Z`).toISOString().startsWith(day));

export const isTimeZone = (value: string): boolean => {
  if (value === LOCAL_TIME_ZONE) return true;

  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

export const offerTimeZoneSchema = z.string().min(1).max(64).refine(isTimeZone);

export const offerConditionSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("signedIn") }),
  z.strictObject({ type: z.literal("staff") }),
  z.strictObject({ type: z.literal("boosting") }),
  z.strictObject({
    type: z.literal("claimedPrefix"),
    prefix: z.string().regex(/^[a-z0-9-]{1,63}$/)
  })
]);

export type OfferCondition = z.infer<typeof offerConditionSchema>;

export type OfferWindow = {
  opensOn: string;
  closesOn: string | null;
  timeZone: string;
};

const MINUTE_MS = 60_000;

export const clampUtcOffset = (minutes: unknown): number =>
  typeof minutes === "number" && Number.isFinite(minutes) ? Math.min(MAX_UTC_OFFSET_MINUTES, Math.max(MIN_UTC_OFFSET_MINUTES, Math.round(minutes))) : 0;

export const dayIn = (timeZone: string, now: Date, utcOffsetMinutes = 0): string =>
  timeZone === LOCAL_TIME_ZONE
    ? new Date(now.getTime() + clampUtcOffset(utcOffsetMinutes) * MINUTE_MS).toISOString().slice(0, 10)
    : new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).format(now);

export const localDay = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const offerState = ({ opensOn, closesOn, timeZone }: OfferWindow, serverNow: Date, utcOffsetMinutes = 0): OfferState => {
  if (!DAY.test(opensOn) || (closesOn !== null && !DAY.test(closesOn)) || !isTimeZone(timeZone)) return "closed";

  const day = dayIn(timeZone, serverNow, utcOffsetMinutes);

  if (day < opensOn) return "upcoming";

  return closesOn === null || day <= closesOn ? "open" : "closed";
};

export const isOfferOpen = (window: OfferWindow, serverNow: Date, utcOffsetMinutes = 0): boolean => offerState(window, serverNow, utcOffsetMinutes) === "open";

export const adventKey = (year: number, day: number): string => `avent-${year}-${String(day).padStart(2, "0")}`;

export const offerKeysQuerySchema = z.array(offerKeySchema).min(1).max(MAX_OFFER_KEYS);

export const offerStatesResponseSchema = z.object({
  serverDay: z.string(),
  offers: z.array(
    z.object({
      key: z.string(),
      state: z.enum(["upcoming", "open", "closed"])
    })
  )
});

export const cosmeticNameSchema = z.record(z.string(), z.string().min(1).max(300));

export const cosmeticItemSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  slot: z.string().nullable(),
  type: z.string(),
  legendary: z.boolean(),
  rarity: z.enum(COSMETIC_RARITIES).default("common"),
  name: cosmeticNameSchema,
  description: cosmeticNameSchema.default({}),
  version: z.number().int().positive(),
  package: z.object({
    url: z.string().url(),
    sha256: z.string().min(1),
    size: z.number().int().nonnegative(),
    signature: z.string().min(1),
    signedAt: z.string().min(1)
  })
});

export type CosmeticItem = z.infer<typeof cosmeticItemSchema>;

export const claimResponseSchema = z.object({
  key: z.string(),
  item: cosmeticItemSchema,
  alreadyOwned: z.boolean(),
  receipt: z.string().nullable()
});

export type ClaimResponse = z.infer<typeof claimResponseSchema>;

export const lockerResponseSchema = z.object({
  claims: z.array(
    z.object({
      key: z.string(),
      item: cosmeticItemSchema,
      claimedAt: z.string()
    })
  )
});

export const giftOfferSchema = z.object({
  key: z.string(),
  title: cosmeticNameSchema,
  state: z.literal("open")
});

export const currentOffersResponseSchema = z.object({
  serverDay: z.string(),
  gifts: z.array(giftOfferSchema),
  decors: z.array(
    z.object({
      key: z.string(),
      item: cosmeticItemSchema
    })
  )
});

export const cosmeticSignedPayload = (item: { id: string; slug: string; version: number; sha256: string; signedAt: string }) => ({
  kind: "cosmetic" as const,
  id: item.id,
  slug: item.slug,
  version: item.version,
  sha256: item.sha256,
  signedAt: item.signedAt
});

const DAY_MS = 86_400_000;

export const addDays = (day: string, days: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

export type SeriesClosing = {
  type: "date";
  day: string;
} | {
  type: "after";
  days: number;
} | {
  type: "never";
};

export type SeriesPlan = {
  prefix: string;
  count: number;
  firstNumber: number;
  digits: number;
  firstDay: string;
  everyDays: number;
  closing: SeriesClosing;
};

export const MAX_SERIES = 64;

export const planSeries = ({ prefix, count, firstNumber, digits, firstDay, everyDays, closing }: SeriesPlan): {
  key: string;
  opensOn: string;
  closesOn: string | null;
}[] =>
  Array.from({ length: Math.max(0, Math.min(MAX_SERIES, Math.floor(count))) }, (_, index) => {
    const opensOn = addDays(firstDay, index * Math.max(0, Math.floor(everyDays)));
    const closesOn = closing.type === "never" ? null : closing.type === "date" ? closing.day : addDays(opensOn, Math.max(0, Math.floor(closing.days) - 1));
    return {
      key: `${prefix}${String(firstNumber + index).padStart(Math.max(1, digits), "0")}`,
      opensOn,
      closesOn: closesOn !== null && closesOn < opensOn ? opensOn : closesOn
    };
  });

export type ItemStatus = "draft" | "scheduled" | "public" | "ended" | "retired";

type StatusOffer = OfferWindow & {
  itemId: string | null;
  status: string;
  conditions: unknown;
};

const isStaffKey = (conditions: unknown) =>
  Array.isArray(conditions) &&
  conditions.some((condition) => typeof condition === "object" && condition !== null && "type" in condition && condition.type === "staff");

export const itemStatus = (itemId: string, retired: boolean, offers: StatusOffer[], now: Date): ItemStatus => {
  if (retired) return "retired";

  const states = offers
    .filter((offer) => offer.itemId === itemId && offer.status === "published" && !isStaffKey(offer.conditions))
    .map((offer) => offerState(offer, now));

  if (states.includes("open")) return "public";
  if (states.includes("upcoming")) return "scheduled";

  return states.length > 0 ? "ended" : "draft";
};