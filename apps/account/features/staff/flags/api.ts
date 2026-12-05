import { apiFetch as request } from "@/lib/api-client";
import type { FeatureFlag, FeatureFlagInput } from "@nowly/shared/feature-flags";

const read = async <T>(response: Response): Promise<T> => {
  const body: unknown = await response.json().catch(() => ({ error: `HTTP_${response.status}` }));

  if (!response.ok) throw body;

  return body as T;
};

const send = async (path: string, method: string, body?: FeatureFlagInput) =>
  read<unknown>(
    await request(`/admin/feature-flags${path}`, {
      method,
      body: body ? JSON.stringify(body) : undefined
    })
  );

export const fetchFlags = async (): Promise<FeatureFlag[]> =>
  (
    await read<{
      flags: FeatureFlag[];
    }>(await request("/admin/feature-flags"))
  ).flags;

export const createFlag = (input: FeatureFlagInput) => send("", "POST", input);

export const updateFlag = (id: string, input: FeatureFlagInput) => send(`/${encodeURIComponent(id)}`, "PATCH", input);

export const publishFlag = (id: string) => send(`/${encodeURIComponent(id)}/publish`, "POST");

export const deleteFlag = (id: string) => send(`/${encodeURIComponent(id)}`, "DELETE");