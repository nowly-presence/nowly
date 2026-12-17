import { matchesPage, matchPaths, withLeadingSlash } from "@nowly/presence-creator/creator-activity";
import type { CreatorDraft, CreatorExtraction, CreatorPage, CreatorTestReport } from "@nowly/presence-creator/creator-types";

export type PageTestStatus = CreatorTestReport["pages"][number]["status"];

export const testableUrl = (draft: CreatorDraft, page: CreatorPage): string | undefined => {
  const domain = draft.domains[0];
  const { mode } = page.match;

  if (!domain) return undefined;
  if (mode === "any") return `https://${domain}/`;
  if (mode !== "equals" && mode !== "startsWith") return undefined;

  const path = matchPaths(page)[0];
  return path ? `https://${domain}${withLeadingSlash(path)}` : `https://${domain}/`;
};

export const pagePasses = (draft: CreatorDraft, page: CreatorPage, extraction: CreatorExtraction): boolean => {
  if (!URL.canParse(extraction.url)) return false;

  const { hostname, pathname } = new URL(extraction.url);

  if (!draft.domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`))) return false;
  if (!matchesPage(page, pathname)) return false;

  const elements = page.variables.filter((variable) => variable.source.kind === "element");
  return elements.length === 0 || elements.some((variable) => extraction.values.some((entry) => entry.variableId === variable.id && Boolean(entry.value)));
};

export const pageTestStatus = (draft: CreatorDraft, page: CreatorPage): PageTestStatus =>
  draft.test?.pages[page.id] ?? (testableUrl(draft, page) ? "untested" : "manual");

export const testReport = (draft: CreatorDraft): CreatorTestReport | undefined =>
  draft.test?.runs
    ? {
        runs: draft.test.runs,
        pages: draft.pages.map((page) => ({
          name: page.name,
          status: pageTestStatus(draft, page)
        }))
      }
    : undefined;