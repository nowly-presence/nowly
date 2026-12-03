import { apiFetch as request } from "@/lib/api-client";
import type { AdminRedeemCode, RedeemCodeUpdate } from "@nowly/shared/redeem-codes";

export type { AdminRedeemCode };

export type CodeInput = {
  code?: string;
  label: string;
  maxUses: number | null;
  startsAt: string | null;
  expiresAt: string | null;
  itemIds: string[];
};

export type ApiFailure = {
  error: string;
  issues?: {
    path: string;
    message: string;
  }[];
};

const read = async <T>(response: Response): Promise<T> => {
  const body: unknown = await response.json().catch(() => ({ error: `HTTP_${response.status}` }));

  if (!response.ok) throw body as ApiFailure;

  return body as T;
};

const send = async <T>(path: string, method: string, body?: CodeInput | RedeemCodeUpdate) =>
  read<T>(
    await request(`/admin/redeem-codes${path}`, {
      method,
      body: body ? JSON.stringify(body) : undefined
    })
  );

export const fetchCodes = async () =>
  (
    await read<{
      codes: AdminRedeemCode[];
    }>(await request("/admin/redeem-codes"))
  ).codes;

export const createCode = (input: CodeInput) =>
  send<{
    code: string;
    entry: AdminRedeemCode;
  }>("", "POST", input);

export const updateCode = (id: string, patch: RedeemCodeUpdate) =>
  send<{
    entry: AdminRedeemCode;
  }>(`/${encodeURIComponent(id)}`, "PATCH", patch);

export const deleteCode = (id: string) =>
  send<{
    ok: true;
  }>(`/${encodeURIComponent(id)}`, "DELETE");