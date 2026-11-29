import { serverEnv } from "@nowly/env/server";
import { canonicalJson } from "@nowly/shared";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const ReceiptSchema = z.strictObject({
  v: z.literal(1),
  id: z.string().min(1).max(64),
  key: z.string().min(1).max(64),
  item: z.string().min(1).max(64),
  day: z.string().min(1).max(10)
});

export type Receipt = z.infer<typeof ReceiptSchema>;

const MAX_RECEIPT_LENGTH = 600;

const secret = (): string | null => serverEnv.COSMETIC_RECEIPT_SECRET ?? null;

const mac = (key: string, body: string) => createHmac("sha256", key).update(body).digest();

export const canIssueReceipts = (): boolean => secret() !== null;

export const issueReceipt = (receipt: Omit<Receipt, "v">): string | null => {
  const key = secret();

  if (!key) return null;

  const body = canonicalJson({
    v: 1,
    ...receipt
  });
  return `${Buffer.from(body).toString("base64url")}.${mac(key, body).toString("base64url")}`;
};

export const readReceipt = (value: unknown): Receipt | null => {
  const key = secret();

  if (!key || typeof value !== "string" || value.length > MAX_RECEIPT_LENGTH) return null;

  const [encoded, signature, extra] = value.split(".");

  if (!encoded || !signature || extra !== undefined) return null;

  const body = Buffer.from(encoded, "base64url").toString("utf8");
  const expected = mac(key, body);
  const given = Buffer.from(signature, "base64url");

  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  try {
    const parsed = ReceiptSchema.safeParse(JSON.parse(body));
    return parsed.success && canonicalJson(parsed.data) === body ? parsed.data : null;
  } catch {
    return null;
  }
};