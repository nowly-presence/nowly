import { apiFetch as request } from "@/lib/api-client";
import type { ExtensionBlock, ExtensionStore } from "@nowly/shared/extension-blocks";

export type AdminBlock = ExtensionBlock & {
  warning: {
    code: "LEGACY_VERSIONS_CANNOT_REACT";
    message: string;
  } | null;
};

export type BlockInput = {
  versions: string[];
  below: string | null;
  store: ExtensionStore | null;
  message: Record<string, string>;
  note: string;
  translate: boolean;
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

const send = async <T>(path: string, method: string, body?: BlockInput) =>
  read<T>(
    await request(`/admin/extension-blocks${path}`, {
      method,
      body: body ? JSON.stringify(body) : undefined
    })
  );

export const fetchBlocks = async () =>
  (
    await read<{
      blocks: AdminBlock[];
    }>(await request("/admin/extension-blocks"))
  ).blocks;

export const createBlock = (input: BlockInput) =>
  send<{
    block: AdminBlock;
  }>("", "POST", input);

export const updateBlock = (id: string, input: BlockInput) =>
  send<{
    block: AdminBlock;
  }>(`/${encodeURIComponent(id)}`, "PATCH", input);

export const liftBlock = (id: string) =>
  send<{
    block: AdminBlock;
  }>(`/${encodeURIComponent(id)}/lift`, "POST");

export const reactivateBlock = (id: string) =>
  send<{
    block: AdminBlock;
  }>(`/${encodeURIComponent(id)}/reactivate`, "POST");

export const deleteBlock = (id: string) =>
  send<{
    ok: true;
  }>(`/${encodeURIComponent(id)}`, "DELETE");