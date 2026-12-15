import { shorten } from "@/features/presence-submissions/submission-translation";
import { hasTranslator, MAX_TRANSLATION_BATCH_CHARACTERS, splitMarkdown, translateTexts } from "@/shared/translation";
import type { AnnouncementLocale } from "@nowly/shared/announcements";

const TITLE_MAX = 160;
const DESCRIPTION_MAX = 600;

export type AnnouncementTexts = {
  title: string;
  description: string;
  content: string;
};

/** Translates the English texts into one language, or returns null when the title or description came back empty. */
export const translateAnnouncementLocale =
  async (source: AnnouncementTexts, locale: AnnouncementLocale, maxWaitMs?: number): Promise<AnnouncementTexts | null> => {
    const markdown = splitMarkdown(source.content);
    const translations = await translateTexts([source.title, source.description, ...markdown.segments], {
      from: "en",
      to: [locale],
      maxWaitMs,
      maxBatchCharacters: MAX_TRANSLATION_BATCH_CHARACTERS
    });

    const [title = "", description = "", ...segments] = translations.get(locale) ?? [];

    if (!title.trim() || !description.trim()) return null;

    return {
      title: shorten(title.trim(), TITLE_MAX),
      description: shorten(description.trim(), DESCRIPTION_MAX),
      content: markdown.join(segments) ?? source.content
    };
  };

export const canTranslateAnnouncements = (): boolean => hasTranslator();