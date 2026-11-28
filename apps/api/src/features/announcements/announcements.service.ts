import { getDb } from "@/db/client";
import { recordAdminAction, type AuditActor } from "@/features/admin/audit.service";
import { announcement } from "@nowly/database/schema/announcement";
import { and, desc, eq, isNull, lte, gt, ne, or } from "drizzle-orm";
import { readReleaseAnnouncements } from "@/features/announcements/announcements.changelog";
import { sameTexts } from "@/features/announcements/announcements.job";
import { ANNOUNCEMENT_FEED_LIMIT, ANNOUNCEMENT_LIMIT, ANNOUNCEMENT_LOCALES, AnnouncementFeedSchema, AnnouncementSchema, isAnnouncementVisible, type Announcement, type AnnouncementInput, type AnnouncementLocale } from "@nowly/shared/announcements";

const iso = (date: Date | null) => date?.toISOString() ?? null;

const MANAGE_LIMIT = 200;
// Extension versions that do not send `full=1` reject the whole feed beyond these.
const LEGACY_TRANSLATIONS_BYTES = 24_000;
const LEGACY_CONTENT_LENGTH = 20_000;
const FEED_ENVELOPE_BYTES = 64;

type Translations = Announcement["translations"];

const fitsLegacy = (translations: Translations): boolean =>
  Buffer.byteLength(JSON.stringify(translations)) <= LEGACY_TRANSLATIONS_BYTES &&
  Object.values(translations).every((texts) => texts.content.length <= LEGACY_CONTENT_LENGTH);

/** The asked language and English, or what an older extension version can read of them. */
const feedTranslations = (translations: Translations, locale: AnnouncementLocale, full: boolean): Translations => {
  const key = translations[locale] ? locale : translations.en ? "en" : ANNOUNCEMENT_LOCALES.find((supported) => translations[supported]);
  const own = key ? translations[key] : undefined;

  if (!key || !own) return translations;

  const alone: Translations = { [key]: own };
  const english: Translations | null = translations.en ? { en: translations.en } : null;
  const pair: Translations = { ...english, ...alone };

  if (full) return pair;

  const candidates = [pair, own.content ? alone : null, english];
  return (
    candidates.find((candidate) => candidate && fitsLegacy(candidate)) ?? {
      [key]: {
        ...own,
        content: ""
      }
    }
  );
};

const toAnnouncement = (row: typeof announcement.$inferSelect) =>
  AnnouncementSchema.parse({
    id: row.id,
    source: "announcement",
    translations: row.translations,
    kind: row.kind,
    severity: row.severity,
    pinned: row.pinned,
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
    expiresAt: iso(row.expiresAt),
    publishedAt: row.publishedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  });

const toDate = (value: string | null) => (value ? new Date(value) : null);

const needsTranslation = (translations: Translations): boolean => Boolean(translations.en) && ANNOUNCEMENT_LOCALES.some((locale) => !translations[locale]);

export type Publication = {
  translate: boolean;
  publishAt?: string;
};

export const createAnnouncement = async (input: AnnouncementInput, actor: AuditActor, { translate, publishAt }: Publication) => {
  const scheduled = publishAt && Date.parse(publishAt) > Date.now() ? new Date(publishAt) : undefined;
  const row = await getDb().transaction(async (tx) => {
    const [created] = await tx
      .insert(announcement)
      .values({
        translations: input.translations,
        kind: input.kind,
        severity: input.severity,
        pinned: input.pinned,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        publishedAt: scheduled,
        translationState: translate && needsTranslation(input.translations) ? "hold" : null
      })
      .returning();
    await recordAdminAction(tx, actor, {
      action: "announcement.create",
      targetType: "announcement",
      targetId: created.id,
      details: { kind: created.kind }
    });
    return created;
  });
  return toAnnouncement(row);
};

export const listManagedAnnouncements = async () => {
  const rows = await getDb().select().from(announcement).orderBy(desc(announcement.publishedAt)).limit(MANAGE_LIMIT);
  return {
    items: rows.map(toAnnouncement),
    translating: rows
      .filter((row) => row.translationState)
      .map((row) => ({
        id: row.id,
        hidden: row.translationState === "hold",
        failed: row.translationError !== null
      }))
  };
};

/**
 * What an edit does to the translations. `translate` queues the missing
 * languages or cancels the queue; without it the queue is left as it is.
 */
const editedTranslation = (current: typeof announcement.$inferSelect, input: AnnouncementInput, translate: boolean | undefined) => {
  const stored = current.translations as Translations;
  const sameEnglish = sameTexts(stored.en, input.translations.en);
  // An editor holding an older copy must not erase the languages translated since.
  const translations = translate === undefined && sameEnglish ? { ...stored, ...input.translations } : input.translations;
  const unlocked = {
    translationLockedUntil: null,
    translationError: null
  };

  if (translate === undefined) return { translations, ...(sameEnglish ? {} : unlocked) };

  const now = new Date();
  const hidden = current.translationState === "hold" || current.publishedAt > now;
  const translationState = translate && needsTranslation(translations) ? (hidden ? "hold" : "live") : null;
  const released = current.translationState === "hold" && !translationState && current.publishedAt < now;
  return { translations, translationState, ...unlocked, ...(released ? { publishedAt: now } : {}) };
};

export const updateAnnouncement = async (id: string, input: AnnouncementInput, actor: AuditActor, translate?: boolean) => {
  const row = await getDb().transaction(async (tx) => {
    const [current] = await tx.select().from(announcement).where(eq(announcement.id, id)).for("update");

    if (!current) return null;

    const [updated] = await tx
      .update(announcement)
      .set({
        ...editedTranslation(current, input, translate),
        kind: input.kind,
        severity: input.severity,
        pinned: input.pinned,
        startsAt: toDate(input.startsAt),
        endsAt: toDate(input.endsAt),
        expiresAt: toDate(input.expiresAt),
        updatedAt: new Date()
      })
      .where(eq(announcement.id, id))
      .returning();

    await recordAdminAction(tx, actor, {
      action: "announcement.update",
      targetType: "announcement",
      targetId: updated.id,
      details: {
        kind: updated.kind,
        pinned: updated.pinned
      }
    });
    return updated;
  });
  return row ? toAnnouncement(row) : null;
};

export const deleteAnnouncement = async (id: string, actor: AuditActor) =>
  getDb().transaction(async (tx) => {
    const [removed] = await tx.delete(announcement).where(eq(announcement.id, id)).returning({
      id: announcement.id,
      kind: announcement.kind
    });

    if (!removed) return false;

    await recordAdminAction(tx, actor, {
      action: "announcement.delete",
      targetType: "announcement",
      targetId: removed.id,
      details: { kind: removed.kind }
    });
    return true;
  });

export const getAnnouncementFeed = async (locale: AnnouncementLocale, full = false) => {
  const now = new Date();
  const rows = await getDb()
    .select()
    .from(announcement)
    .where(
      and(
        lte(announcement.publishedAt, now),
        or(isNull(announcement.translationState), ne(announcement.translationState, "hold")),
        or(isNull(announcement.startsAt), lte(announcement.startsAt, now)),
        or(isNull(announcement.expiresAt), gt(announcement.expiresAt, now))
      )
    )
    .orderBy(desc(announcement.pinned), desc(announcement.publishedAt))
    .limit(ANNOUNCEMENT_LIMIT);
  const posts = rows.map(toAnnouncement).filter((item) => isAnnouncementVisible(item, now.getTime()));

  const releases = await readReleaseAnnouncements(locale, now.getTime());
  const items = [...posts, ...releases]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, ANNOUNCEMENT_LIMIT)
    .map((item) => ({
      ...item,
      translations: feedTranslations(item.translations, locale, full)
    }));

  let size = FEED_ENVELOPE_BYTES;

  // Clients refuse a larger feed: the last notices are left out.
  return AnnouncementFeedSchema.parse({ items: items.filter((item) => (size += Buffer.byteLength(JSON.stringify(item)) + 1) <= ANNOUNCEMENT_FEED_LIMIT) });
};