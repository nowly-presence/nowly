import { getDb } from "@/db/client";
import { presenceReportMessage } from "@nowly/database/schema/report";
import type { LocaleString } from "@nowly/locales";
import { hasTranslator, MAX_TRANSLATION_BATCH_CHARACTERS, translateTexts } from "@/shared/translation";
import { and, eq } from "drizzle-orm";
import { ReportError } from "./report-errors";

export class ReportTranslationUnavailableError extends Error {
  constructor() {
    super("Report translation is not configured");
    this.name = "ReportTranslationUnavailableError";
  }
}

export const translateReportMessage = async (reportId: string, messageId: string, locale: LocaleString): Promise<string> => {
  if (!hasTranslator()) throw new ReportTranslationUnavailableError();

  const [message] = await getDb()
    .select({ body: presenceReportMessage.body })
    .from(presenceReportMessage)
    .where(and(eq(presenceReportMessage.id, messageId), eq(presenceReportMessage.reportId, reportId)))
    .limit(1);

  if (!message) throw new ReportError("REPORT_NOT_FOUND");

  const body = message.body.trim();

  if (!body) return "";

  const translations = await translateTexts([body], {
    from: "auto",
    to: [locale],
    maxBatchCharacters: MAX_TRANSLATION_BATCH_CHARACTERS,
    trace: {
      source: "presence-report",
      id: messageId
    }
  });

  return translations.get(locale)?.[0]?.trim() || body;
};