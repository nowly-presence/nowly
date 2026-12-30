import { FALLBACK_LOCALE } from "@nowly/locales";
import type { PresenceAnnouncement } from "../presence-announcement";
import { getPresenceMeta, getPresenceVersion, getVersionHistory } from "../presence.repository";
import type { VersionEntry } from "../presence.types";

type PresenceAuthor = NonNullable<PresenceAnnouncement["author"]>;

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

const trimString = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);

const localizedText = (value: unknown): string | null => {
  const direct = trimString(value);

  if (direct) return direct;

  const localized = asRecord(value);

  if (!localized) return null;

  return (
    trimString(localized[FALLBACK_LOCALE]) ??
    Object.values(localized)
      .map(trimString)
      .find((text): text is string => Boolean(text)) ??
    null
  );
};

export const presenceAnnouncementName = (metadata: unknown, fallback: string): string => {
  const meta = asRecord(metadata);
  return localizedText(meta?.name) ?? fallback;
};

export const presenceAnnouncementAuthorName = (metadata: unknown): string | null => {
  const meta = asRecord(metadata);
  const author = meta?.author;

  if (typeof author === "string") return trimString(author);

  const record = asRecord(author);
  return trimString(record?.name) ?? trimString(record?.github) ?? null;
};

const authorOf = (metadata: Record<string, unknown>, latest: VersionEntry | null): PresenceAuthor | undefined => {
  const record = asRecord(metadata.author);
  const name = trimString(record?.name) ?? trimString(metadata.author) ?? trimString(latest?.author);
  const github = trimString(record?.github)?.replace(/^@/, "") ?? trimString(latest?.authorGithub);
  const discordValue = record?.discord;
  const discord = trimString(discordValue) ?? trimString(asRecord(discordValue)?.id);
  const author: PresenceAuthor = { ...(name ? { name } : {}), ...(github ? { github } : {}), ...(discord ? { discord } : {}) };

  return Object.keys(author).length > 0 ? author : undefined;
};

const localizedChangelog = (raw: string): string => {
  if (!raw.trim()) return "";

  try {
    const parsed: unknown = JSON.parse(raw);
    const record = asRecord(parsed);

    if (record) return localizedText(record) ?? "";
  } catch {
    // Plain text changelogs are stored as-is.
  }

  return raw;
};

/** Builds the announcement payload for an already published presence from its catalog entry. */
export const buildPresenceAnnouncementInput = async (slug: string): Promise<PresenceAnnouncement | null> => {
  const [metadata, currentVersion, history] = await Promise.all([
    getPresenceMeta(slug),
    getPresenceVersion(slug),
    getVersionHistory(slug)
  ]);

  if (!metadata) return null;

  const latest = history[0] ?? null;
  const version = currentVersion ?? latest?.version ?? "0.0.0";
  const firstRelease =
    latest?.versionType === "new" ||
    (latest !== null && !latest.versionType && latest.version === "1.0.0") ||
    (!latest && (!currentVersion || currentVersion === "1.0.0"));
  const color = trimString(metadata.color);
  const author = authorOf(metadata, latest);

  return {
    slug,
    name: presenceAnnouncementName(metadata, slug),
    version,
    kind: firstRelease ? "published" : "updated",
    changelog: localizedChangelog(latest?.changelog ?? ""),
    ...(color ? { color } : {}),
    ...(author ? { author } : {})
  };
};