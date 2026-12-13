import { isDiscordAppId, NOWLY_DISCORD_APP_ID } from "./discord-app";

export type ContentRefusal = "DISCORD_APP_RESERVED" | "MALICIOUS_SITE" | "ADULT_SITE";

export const parseHostList = (text: string): Set<string> =>
  new Set(
    text
      .split("\n")
      .map((line) => line.trim().split(/\s+/).at(-1) ?? "")
      .filter((host) => host.includes(".") && !host.startsWith("#") && host !== "0.0.0.0")
  );

export const isListedHost = (host: string, hosts: ReadonlySet<string>): boolean => {
  const labels = host.toLowerCase().replace(/^\*\./, "").split(".");

  return labels.slice(0, -1).some((_, index) => hosts.has(labels.slice(index).join(".")));
};

export const contentRefusal = (input: {
  discordAppId?: string;
  domains: readonly string[];
  officialApps: ReadonlyMap<string, string>;
  updatedSlug?: string;
  adultHosts: ReadonlySet<string>;
  maliciousHosts: ReadonlySet<string>;
}): ContentRefusal | null => {
  const id = input.discordAppId?.trim();
  const official = isDiscordAppId(id) ? input.officialApps.get(id) : undefined;

  if (official !== undefined && official !== input.updatedSlug) return "DISCORD_APP_RESERVED";

  if (input.domains.some((domain) => isListedHost(domain, input.maliciousHosts))) return "MALICIOUS_SITE";

  const own = isDiscordAppId(id) && id !== NOWLY_DISCORD_APP_ID && official === undefined;

  return !own && input.domains.some((domain) => isListedHost(domain, input.adultHosts)) ? "ADULT_SITE" : null;
};