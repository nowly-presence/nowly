import { getDb } from "@/db/client";
import { canTranslateAnnouncements, translateAnnouncementLocale, type AnnouncementTexts } from "@/features/announcements/announcements.translation";
import { announcement } from "@nowly/database/schema/announcement";
import { ANNOUNCEMENT_LOCALES, AnnouncementTranslationsSchema, type Announcement, type AnnouncementLocale } from "@nowly/shared/announcements";
import { and, asc, eq, isNotNull, isNull, lt, or } from "drizzle-orm";

// Renewed after each language: long enough for the slowest one to wait for its turn.
const LOCK_MS = 15 * 60_000;
const RETRY_MS = 5 * 60_000;
const POLL_MS = 30_000;
const ERROR_MAX_LENGTH = 300;

type Row = typeof announcement.$inferSelect;
type Translations = Announcement["translations"];

export const sameTexts = (a: AnnouncementTexts | undefined, b: AnnouncementTexts | undefined): boolean =>
  a?.title === b?.title && a?.description === b?.description && a?.content === b?.content;

const claimable = (now: Date) =>
  and(isNotNull(announcement.translationState), or(isNull(announcement.translationLockedUntil), lt(announcement.translationLockedUntil, now)));

const claimNext = async (): Promise<Row | null> => {
  const now = new Date();
  const [next] = await getDb()
    .select({
      id: announcement.id,
      updatedAt: announcement.updatedAt
    })
    .from(announcement)
    .where(claimable(now))
    .orderBy(asc(announcement.publishedAt))
    .limit(1);

  if (!next) return null;

  const [row] = await getDb()
    .update(announcement)
    .set({
      translationLockedUntil: new Date(now.getTime() + LOCK_MS),
      updatedAt: next.updatedAt
    })
    .where(and(eq(announcement.id, next.id), claimable(now)))
    .returning();
  return row ?? claimNext();
};

/** Writes under a row lock, unless the English text changed or the translation was cancelled meanwhile. */
const writeIfCurrent = (id: string, source: AnnouncementTexts | undefined, changes: (current: Row) => Partial<Row>): Promise<boolean> =>
  getDb().transaction(async (tx) => {
    const [current] = await tx.select().from(announcement).where(eq(announcement.id, id)).for("update");

    if (!current?.translationState || !sameTexts((current.translations as Translations).en, source)) return false;

    await tx
      .update(announcement)
      .set({
        updatedAt: current.updatedAt,
        ...changes(current)
      })
      .where(eq(announcement.id, id));
    return true;
  });

// A language that does not fit keeps its title and description only.
const withLocale = (translations: Translations, locale: AnnouncementLocale, texts: AnnouncementTexts): Translations => {
  const next = {
    [locale]: texts,
    ...translations
  };
  return AnnouncementTranslationsSchema.safeParse(next).success
    ? next
    : {
        [locale]: {
          ...texts,
          content: ""
        },
        ...translations
      };
};

const finished = (current: Row): Partial<Row> => {
  const now = new Date();
  // A held announcement appears now, unless it is scheduled for later.
  const publication = current.translationState === "hold" && current.publishedAt < now ? { publishedAt: now, updatedAt: now } : {};
  return {
    translationState: null,
    translationLockedUntil: null,
    translationError: null,
    ...publication
  };
};

const translateRow = async (row: Row, source: AnnouncementTexts | undefined): Promise<void> => {
  const translations = row.translations as Translations;

  // One language at a time: what is done is saved, and a restart resumes from there.
  for (const locale of ANNOUNCEMENT_LOCALES) {
    if (!source || translations[locale]) continue;

    const texts = await translateAnnouncementLocale(source, locale);

    if (!texts) throw new Error(`The translation to ${locale} came back empty.`);

    const saved = await writeIfCurrent(row.id, source, (current) => ({
      translations: withLocale(current.translations as Translations, locale, texts),
      translationLockedUntil: new Date(Date.now() + LOCK_MS),
      translationError: null
    }));

    if (!saved) return;
  }

  await writeIfCurrent(row.id, source, finished);
};

const run = async (): Promise<void> => {
  if (!canTranslateAnnouncements()) return;

  for (let row = await claimNext(); row; row = await claimNext()) {
    const { id } = row;
    const source = (row.translations as Translations).en;

    await translateRow(row, source).catch(async (error: unknown) => {
      console.warn(`Announcement ${id} is not translated yet.`, error);
      await writeIfCurrent(id, source, () => ({
        translationError: (error instanceof Error ? error.message : "Unknown error").slice(0, ERROR_MAX_LENGTH),
        translationLockedUntil: new Date(Date.now() + RETRY_MS)
      }));
    });
  }
};

let running: Promise<void> | null = null;

/** Translates every waiting announcement. A call made while one runs shares it. */
export const translatePendingAnnouncements = (): Promise<void> =>
  (running ??= run().finally(() => {
    running = null;
  }));

export const kickAnnouncementTranslations = (): void => {
  void translatePendingAnnouncements().catch((error: unknown) => console.warn("Announcement translations stopped.", error));
};

/** Resumes what a restart interrupted and retries failures. */
export const startAnnouncementTranslations = (): void => {
  kickAnnouncementTranslations();
  setInterval(kickAnnouncementTranslations, POLL_MS);
};