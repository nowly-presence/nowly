import { serverEnv } from "@nowly/env/server";

export const purgeCloudflareFiles = async (urls: string[]): Promise<void> => {
  const token = serverEnv.CLOUDFLARE_API_TOKEN;
  const zone = serverEnv.CLOUDFLARE_ZONE_ID;

  if (!token || !zone || urls.length === 0) return;

  const response = await fetch(`https://api.cloudflare.com/client/v4/zones/${zone}/purge_cache`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ files: urls })
  });

  if (!response.ok) throw new Error(`Cloudflare purge failed (${response.status})`);
};