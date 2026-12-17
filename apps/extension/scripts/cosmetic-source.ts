import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { z } from "zod";
import { COSMETIC_RARITIES, offerConditionSchema, offerDaySchema, offerKeySchema, offerTimeZoneSchema, OFFER_KINDS } from "@nowly/shared/cosmetic-offers";

const ENGINE_KEYS = ["id", "type", "slot", "library", "layer", "order", "appearance", "variables", "variants"] as const;
const texts = z.record(z.string(), z.string().trim().min(1).max(300));

export const releaseSchema = z.strictObject({
  name: texts.refine((value) => Boolean(value.en), "name.en is required"),
  description: texts.default({}),
  legendary: z.boolean().default(false),
  rarity: z.enum(COSMETIC_RARITIES).optional(),
  offers: z
    .array(
      z
        .strictObject({
          key: offerKeySchema,
          kind: z.enum(OFFER_KINDS),
          opensOn: offerDaySchema,
          closesOn: offerDaySchema.nullable().default(null),
          timeZone: offerTimeZoneSchema.default("local"),
          conditions: z.array(offerConditionSchema).max(8).default([]),
          title: texts.default({}),
          status: z.enum(["draft", "published"]).default("draft")
        })
        .refine((offer) => offer.closesOn === null || offer.closesOn >= offer.opensOn, {
          path: ["closesOn"]
        })
    )
    .default([])
});

export type CosmeticRelease = z.infer<typeof releaseSchema>;

export const MANIFEST_FILES = ["manifest.json", "cosmetic.json"] as const;

export const readCosmeticSource = (directory: string): {
  manifest: Record<string, unknown>;
  release: unknown;
} => {
  const file = MANIFEST_FILES.map((name) => join(directory, name)).find((path) => existsSync(path));

  if (!file) throw new Error(`No manifest.json in ${directory}`);

  const data: Record<string, unknown> = JSON.parse(readFileSync(file, "utf-8"));
  const manifest = Object.fromEntries(Object.entries(data).filter(([key]) => (ENGINE_KEYS as readonly string[]).includes(key)));
  const release = Object.fromEntries(Object.entries(data).filter(([key]) => !(ENGINE_KEYS as readonly string[]).includes(key)));
  return { manifest, release };
};