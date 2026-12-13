import { parseHostList } from "@nowly/shared/content-rules";

const SOURCES = {
  adult: ["https://raw.githubusercontent.com/StevenBlack/hosts/master/alternates/porn-only/hosts"],
  malicious: [
    "https://malware-filter.gitlab.io/malware-filter/urlhaus-filter-hosts.txt",
    "https://malware-filter.gitlab.io/malware-filter/phishing-filter-hosts.txt",
    "https://blocklistproject.github.io/Lists/scam.txt",
    "https://blocklistproject.github.io/Lists/ransomware.txt"
  ]
};
const REFRESH_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 20_000;

export type HostListName = keyof typeof SOURCES;

type HostList = {
  hosts: Set<string>;
  nextFetchAt: number;
  pending: Promise<void> | null;
};

const lists = new Map<HostListName, HostList>();

export const isHostListName = (value: string): value is HostListName => Object.hasOwn(SOURCES, value);

const download = async (url: string): Promise<string> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  return response.text();
};

const refresh = async (name: HostListName, list: HostList): Promise<void> => {
  const results = await Promise.allSettled(SOURCES[name].map(download));
  const texts = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));

  const complete = texts.length === results.length;
  const parsed = parseHostList(texts.join("\n"));

  if (parsed.size && (complete || !list.hosts.size)) list.hosts = parsed;

  list.nextFetchAt = Date.now() + (complete ? REFRESH_MS : RETRY_MS);
};

export const getHostList = async (name: HostListName): Promise<ReadonlySet<string>> => {
  const list = lists.get(name) ?? {
    hosts: new Set<string>(),
    nextFetchAt: 0,
    pending: null
  };
  lists.set(name, list);

  if (Date.now() >= list.nextFetchAt) list.pending ??= refresh(name, list).finally(() => (list.pending = null));
  if (!list.hosts.size && list.pending) await list.pending;

  return list.hosts;
};