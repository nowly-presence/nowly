import { z } from "zod";
import { ANNOUNCEMENT_LOCALES } from "./announcements";

export const EXTENSION_STORES = ["chrome", "firefox"] as const;

export type ExtensionStore = (typeof EXTENSION_STORES)[number];

// First version whose client code can show the block screen: older ones cannot react.
export const EXTENSION_BLOCK_MIN_VERSION = "2.6.3";
export const EXTENSION_BLOCK_MAX_VERSIONS = 50;
export const EXTENSION_BLOCK_MESSAGE_MAX_LENGTH = 600;

const VERSION_PATTERN = /^\d{1,6}(\.\d{1,6}){0,3}$/;

/** 1 to 4 dot-separated numeric parts, missing parts are 0. Null when invalid. */
export const parseExtensionVersion = (value: string): [number, number, number, number] | null => {
  if (!VERSION_PATTERN.test(value)) return null;

  const parts = value.split(".").map(Number);
  return [parts[0], parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 0];
};

/** Negative, 0 or positive. Null when either version is invalid. */
export const compareExtensionVersions = (a: string, b: string): number | null => {
  const left = parseExtensionVersion(a);
  const right = parseExtensionVersion(b);

  if (!left || !right) return null;

  for (let index = 0; index < 4; index++) if (left[index] !== right[index]) return left[index] - right[index];

  return 0;
};

export const extensionVersionSchema = z
  .string()
  .trim()
  .refine((value) => parseExtensionVersion(value) !== null, "Invalid version");

const localeSchema = z.enum(ANNOUNCEMENT_LOCALES);
const messageText = z.string().trim().min(1).max(EXTENSION_BLOCK_MESSAGE_MAX_LENGTH);

export const ExtensionBlockMessageSchema = z.partialRecord(localeSchema, messageText).refine((value) => Boolean(value.en), "The English message is required");

const targeting = {
  versions: z.array(extensionVersionSchema).max(EXTENSION_BLOCK_MAX_VERSIONS).default([]),
  below: extensionVersionSchema.nullable().default(null),
  store: z.enum(EXTENSION_STORES).nullable().default(null)
};

const hasTarget = (value: { versions: string[]; below: string | null }) => value.versions.length > 0 || value.below !== null;

export const ExtensionBlockInputSchema = z
  .strictObject({
    ...targeting,
    message: ExtensionBlockMessageSchema,
    note: z.string().trim().max(2000).default(""),
    translate: z.boolean().default(true)
  })
  .refine(hasTarget, "A block needs at least one version or a below limit");

export const ExtensionBlockSchema = z.strictObject({
  id: z.string().min(1).max(100),
  status: z.enum(["active", "lifted"]),
  ...targeting,
  message: ExtensionBlockMessageSchema,
  note: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
  createdBy: z.string().nullable()
});

export type ExtensionBlock = z.infer<typeof ExtensionBlockSchema>;

export const ExtensionBlockQuerySchema = z.strictObject({
  version: z.string(),
  store: z.enum(EXTENSION_STORES).optional()
});

export const ExtensionBlockPublicSchema = z.strictObject({
  blocked: z.boolean(),
  message: z.record(z.string(), z.string()).nullable()
});

export type ExtensionBlockPublic = z.infer<typeof ExtensionBlockPublicSchema>;

type Matchable = Pick<ExtensionBlock, "status" | "versions" | "below" | "store">;

/** Pure: does an active block hit this version on this store? */
export const blockMatches = (block: Matchable, version: string, store: ExtensionStore | null): boolean => {
  if (block.status !== "active" || !hasTarget(block)) return false;

  if (block.store !== null && block.store !== store) return false;

  if (parseExtensionVersion(version) === null) return false;

  if (block.versions.some((entry) => compareExtensionVersions(entry, version) === 0)) return true;

  return block.below !== null && (compareExtensionVersions(version, block.below) ?? 0) < 0;
};

/** Staff warning: a block reaching versions older than the first one with client code. */
export const blockReachesLegacyVersions = (block: Pick<ExtensionBlock, "versions" | "below">): boolean =>
  block.below !== null || block.versions.some((entry) => (compareExtensionVersions(entry, EXTENSION_BLOCK_MIN_VERSION) ?? 0) < 0);