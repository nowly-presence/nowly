import { user } from "@nowly/database/schema/auth";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDatabase, seedExtensionToken, seedUser, type TestDatabase } from "./database";
import { inject, mount } from "./http";

const translator = vi.hoisted(() => ({
  hasTranslator: vi.fn(() => true),
  translateTexts: vi.fn(
    async (
      texts: string[],
      options: {
        to: string[];
      }
    ) =>
      new Map(
        options.to.map((locale) => [
          locale,
          texts.map((text) => `[${locale}] ${text}`)
        ])
      )
  )
}));

vi.mock("@/shared/translation", () => ({
  hasTranslator: translator.hasTranslator,
  translateTexts: translator.translateTexts,
  MAX_TRANSLATION_BATCH_CHARACTERS: 20_000
}));

const KEY = "k".repeat(40);
const MODERATOR = "moderator-1";
const ADMIN = "admin-1";

let database: TestDatabase;
let admin: Record<string, string>;

const app = async () => {
  const { presenceReportRoutes } = await import("@/features/presence-reports/presence-reports.routes");
  return mount("/", presenceReportRoutes);
};

const call = async (method: string, url: string, headers: Record<string, string>, payload?: unknown) => inject(await app(), { method, url, headers, payload });

beforeAll(async () => {
  database = await createTestDatabase();
});
afterAll(async () => {
  await database.close();
});
beforeEach(async () => {
  await database.reset();
  translator.hasTranslator.mockReset();
  translator.hasTranslator.mockReturnValue(true);
  translator.translateTexts.mockReset();
  translator.translateTexts.mockImplementation(
    async (
      texts: string[],
      options: {
        to: string[];
      }
    ) =>
      new Map(
        options.to.map((locale) => [
          locale,
          texts.map((text) => `[${locale}] ${text}`)
        ])
      )
  );

  for (const id of [MODERATOR, ADMIN]) await seedUser(database.db, id);

  await database.db.update(user).set({ role: "moderator" }).where(eq(user.id, MODERATOR));
  await database.db.update(user).set({ role: "admin" }).where(eq(user.id, ADMIN));
  admin = {
    authorization: `Bearer ${await seedExtensionToken({
      userId: ADMIN,
      scopes: ["admin"]
    })}`
  };
});

const createReport = async () => {
  const created = await call(
    "POST",
    "/presence-reports",
    { "x-reporter-key": KEY },
    {
      slug: "youtube",
      message: "Title is wrong in fullscreen",
      anonymous: true,
      notify: true
    }
  );
  return created.json().id as string;
};

describe("report message translation", { timeout: 20_000 }, () => {
  it("translates a stored message into the staff member's locale", async () => {
    const reportId = await createReport();

    const report = await call("GET", `/admin/presence-reports/${reportId}`, admin);

    const messageId = report.json().messages[0].id as string;

    const translated = await call("POST", `/admin/presence-reports/${reportId}/messages/${messageId}/translate`, admin, { locale: "fr-FR" });

    expect(translated.statusCode).toBe(200);
    expect(translated.json()).toEqual({ text: "[fr-FR] Title is wrong in fullscreen" });
    expect(translator.translateTexts).toHaveBeenCalledWith(
      ["Title is wrong in fullscreen"],
      expect.objectContaining({
        from: "auto",
        to: ["fr-FR"]
      })
    );
  });

  it("reports missing translation configuration, unknown messages and provider failures", async () => {
    const reportId = await createReport();

    const report = await call("GET", `/admin/presence-reports/${reportId}`, admin);

    const messageId = report.json().messages[0].id as string;
    const url = `/admin/presence-reports/${reportId}/messages/${messageId}/translate`;

    expect((await call("POST", url, admin, { locale: "not-a-locale" })).statusCode).toBe(400);
    expect((await call("POST", `/admin/presence-reports/${reportId}/messages/missing/translate`, admin, { locale: "fr-FR" })).statusCode).toBe(404);

    translator.hasTranslator.mockReturnValue(false);
    expect((await call("POST", url, admin, { locale: "fr-FR" })).statusCode).toBe(503);

    translator.hasTranslator.mockReturnValue(true);
    translator.translateTexts.mockRejectedValueOnce(new Error("Azure down"));
    expect((await call("POST", url, admin, { locale: "fr-FR" })).statusCode).toBe(502);
  });
});