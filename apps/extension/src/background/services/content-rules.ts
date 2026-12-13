import { fetchPresenceCatalog } from "@/background/managers/presence-manager";
import { getEffectiveApiUrl } from "@/background/services/api-state";
import { supportsMultiActivity } from "@/background/services/host-capabilities";
import { getPresences } from "@/background/storage/presences.store";
import { contentRefusal, parseHostList, type ContentRefusal } from "@nowly/shared/content-rules";
import { isDiscordAppId } from "@nowly/shared/discord-app";

const LIST_TTL_MS = 24 * 60 * 60 * 1000;
const APPS_TTL_MS = 10 * 60 * 1000;
const RETRY_MS = 60 * 1000;

type StoredList = {
  at: number;
  text: string;
};

type HostListName = "adult" | "malicious";

const lists: Partial<
  Record<
    HostListName,
    {
      until: number;
      hosts: Set<string>;
    }
  >
> = {};
let apps: {
  until: number;
  ids: Map<string, string>;
} | null = null;

const hostList = async (name: HostListName): Promise<Set<string>> => {
  const cached = lists[name];

  if (cached && Date.now() < cached.until) return cached.hosts;

  const key = `safetyHosts:${name}`;
  const stored = (await chrome.storage.local.get(key))[key] as StoredList | undefined;
  let text = stored?.text ?? "";
  let fresh = Boolean(stored) && Date.now() - (stored?.at ?? 0) < LIST_TTL_MS;

  if (!fresh) {
    const response = await fetch(`${getEffectiveApiUrl()}/safety/hosts/${name}`).catch(() => null);

    if (response?.ok) {
      text = await response.text();
      fresh = true;
      await chrome.storage.local.set({
        [key]: {
          at: Date.now(),
          text
        } satisfies StoredList
      });
    }
  }

  const hosts = parseHostList(text);
  lists[name] = {
    until: Date.now() + (fresh ? APPS_TTL_MS : RETRY_MS),
    hosts
  };
  return hosts;
};

const officialApps = async (): Promise<Map<string, string>> => {
  if (apps && Date.now() < apps.until) return apps.ids;

  const catalog = await fetchPresenceCatalog().catch(() => null);

  const entries =
    catalog ??
    Object.entries(await getPresences()).map(([slug, stored]) => ({
      slug,
      discordAppId: stored.release?.metadata.discordAppId,
      source: stored.source
    }));
  const ids = new Map(
    entries.flatMap((entry) =>
      ("source" in entry && entry.source === "creator") || !isDiscordAppId(entry.discordAppId) ? [] : [[entry.discordAppId, entry.slug] as const]
    )
  );

  apps = {
    until: Date.now() + (catalog ? APPS_TTL_MS : RETRY_MS),
    ids
  };
  return ids;
};

export const checkContent = async (input: {
  discordAppId?: string;
  domains: readonly string[];
  updatedSlug?: string;
}): Promise<ContentRefusal | null> => {
  const discordAppId = supportsMultiActivity() ? input.discordAppId : undefined;
  const ownApp = isDiscordAppId(discordAppId);
  const hasDomains = input.domains.length > 0;
  const [ids, adultHosts, maliciousHosts] = await Promise.all([
    ownApp ? officialApps() : new Map<string, string>(),
    hasDomains ? hostList("adult") : new Set<string>(),
    hasDomains ? hostList("malicious") : new Set<string>()
  ]);

  return contentRefusal({
    ...input,
    discordAppId,
    officialApps: ids,
    adultHosts,
    maliciousHosts
  });
};