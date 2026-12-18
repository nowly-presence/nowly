import type { PresencePayload } from "@/shared/types/native";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";

export type PresenceData = {
  name?: string;
  appName?: string;
  details?: string;
  state?: string;
  detailsUrl?: string;
  stateUrl?: string;
  startTimestamp?: number;
  endTimestamp?: number;
  largeImageKey?: string;
  largeImageText?: string;
  smallImageKey?: string;
  smallImageText?: string;
  type?: number;
  statusDisplayType?: 0 | 1 | 2;
  buttons?: {
    label: string;
    url: string;
  }[];
};

export type PresenceMetadata = {
  slug: string;
  name: string;
  author: {
    name: string;
    github?: string;
    discord?: string;
  };
  contributors?: {
    name: string;
    github?: string;
    discord?: string;
  }[];
  description: Record<string, string>;
  longDescription?: Record<string, string>;
  url: string[];
  regExp?: string;
  color: string;
  category: "streaming" | "music" | "video" | "social" | "gaming" | "tools" | "ai" | "learning" | "creator" | "other";
  tags?: string[];
  features?: Record<string, string[]>;
  version?: string | null;
  settings?: Record<string, unknown>;
  locales?: Record<string, Record<string, string>>;
  world?: "main" | "isolated";
  runAt?: "document_start" | "document_end" | "document_idle";
  iframe?: boolean;
  iFrameRegExp?: string;
  discordNative?: boolean;
  discordAppId?: string;
  imageProxy?: {
    hostSuffixes: string[];
    headers?: Record<string, string>;
  };
};

export type PresenceRelease = {
  slug: string;
  version: string;
  metadata: PresenceMetadata;
  bundle: string;
  sha256: string;
  metadataHash: string;
  iframeBundle?: string;
  iframeSha256?: string;
  signature: string;
  signedAt: string;
  totalInstalls?: number;
  activeUsers?: number;
  addedAt?: string | null;
  lastUpdated?: string | null;
};

export type PresenceSchedule = {
  start?: string;
  end?: string;
  days: number[];
};

export type CreatorRunData = {
  draftId: string;
  submissionId?: string;
  updatedAt: number;
  draft: CreatorDraft;
  logoUrl?: string;
  logoHash?: string;
  iconUrl?: string;
  iconHash?: string;
};

export type StoredPresence = {
  metadata: PresenceMetadata;
  release: PresenceRelease;
  enabled: boolean;
  installedAt: number;
  updatedAt?: number;
  snoozeUntil?: number;
  schedule?: PresenceSchedule;
  source?: "store" | "bundle" | "local" | "creator";
  creator?: CreatorRunData;
};

export type InstalledPresences = Record<string, StoredPresence>;

export type BroadcastActivity = {
  slug: string;
  presence: PresencePayload;
  updatedAt: number;
  appId?: string;
};

export type CurrentActivity = BroadcastActivity & {
  others?: BroadcastActivity[];
};

export type PresenceDebug = {
  stage: string;
  message: string;
  url?: string;
  updatedAt: number;
};

export type PresenceSettings = Record<string, unknown>;

export type PresenceCatalogItem = {
  slug: string;
  name?: string | Record<string, string>;
  description?: string | Record<string, string>;
  longDescription?: string | Record<string, string>;
  category?: PresenceMetadata["category"];
  color?: string;
  author?: {
    name: string;
    github?: string;
    discord?: string;
  };
  contributors?: {
    name: string;
    github?: string;
    discord?: string;
  }[];
  version?: string | null;
  url?: string[];
  features?: Record<string, string[]>;
  settings?: Record<string, unknown>;
  locales?: Record<string, Record<string, string>>;
  totalInstalls?: number;
  activeUsers?: number;
  likes?: number;
  addedAt: string | null;
  lastUpdated: string | null;
  discordNative?: boolean;
  discordAppId?: string;
};

export type TabActivity = {
  tabId: number;
  slug: string;
  presence: PresencePayload;
  updatedAt: number;
};

export type TabState = {
  tabId: number | null;
  hostname: string | null;
  muted: boolean;
  installedSlug: string | null;
  silent: boolean;
  activities: TabActivity[];
};