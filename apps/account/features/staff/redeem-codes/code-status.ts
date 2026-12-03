import type { AdminRedeemCode } from "@/features/staff/redeem-codes/api";

export type CodeStatus = "disabled" | "expired" | "scheduled" | "exhausted" | "active";

export const codeStatus = (code: AdminRedeemCode, now: number): CodeStatus => {
  if (code.disabledAt) return "disabled";
  if (code.expiresAt && Date.parse(code.expiresAt) <= now) return "expired";
  if (code.startsAt && Date.parse(code.startsAt) > now) return "scheduled";
  if (code.maxUses !== null && code.usedCount >= code.maxUses) return "exhausted";

  return "active";
};

export const toIso = (value: string): string | null => (value ? new Date(value).toISOString() : null);