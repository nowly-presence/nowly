import type { LocaleString as LongLocale } from "@nowly/locales";
import type { z } from "zod";
import { pageWithOptions } from "./creator-options";
import type { CreatorDraft, CreatorPage, CreatorVariable, LocalizedText } from "./creator-types";

export type CreatorToolGroup = "presences" | "identity" | "pages" | "variables" | "conditions";

export type CreatorToolOutcome = {
  draft: CreatorDraft;
  summary: string;
} | {
  error: string;
};

export type CreatorTool<Schema extends z.ZodType = z.ZodType> = {
  name: string;
  group: CreatorToolGroup;
  description: string;
  input: Schema;
  run(draft: CreatorDraft, input: z.output<Schema>): CreatorToolOutcome;
};

export const defineTool = <Schema extends z.ZodType>(tool: CreatorTool<Schema>): CreatorTool<Schema> => tool;

export const fail = (
  error: string
): {
  error: string;
} => ({ error });

export const pageIndex = (draft: CreatorDraft, ref: string): number => {
  const byId = draft.pages.findIndex((page) => page.id === ref);

  return byId >= 0 ? byId : draft.pages.findIndex((page) => page.name.toLowerCase() === ref.trim().toLowerCase());
};

export const editPage = (draft: CreatorDraft, ref: string, change: (page: CreatorPage) =>
  | {
      page: CreatorPage;
      summary: string;
    }
  | {
      error: string;
    }): CreatorToolOutcome => {
  const index = pageIndex(draft, ref);

  if (index < 0) return fail(`No page "${ref}". Use the page id or name from get_presence.`);

  const changed = change(draft.pages[index]);

  if ("error" in changed) return changed;

  return {
    draft: {
      ...draft,
      pages: draft.pages.map((page, position) => (position === index ? changed.page : page))
    },
    summary: changed.summary
  };
};

export const variableIn = (page: CreatorPage, ref: string): CreatorVariable | undefined =>
  page.variables.find((variable) => variable.id === ref || variable.name === ref);

export const knownVariables = (draft: CreatorDraft, page: CreatorPage): CreatorVariable[] => pageWithOptions(draft, page).variables;

export const textFor = (draft: CreatorDraft, text: LocalizedText, value: string, locale?: LongLocale): LocalizedText => ({
  ...text,
  [locale ?? draft.baseLocale]: value
});

export const resolveRef = <Result>(current: CreatorPage, input: {
  kind: string;
  variable?: string;
}):
  | Result
  | {
      error: string;
    } => {
  if (input.kind !== "variable") return input as Result;

  const found = variableIn(current, input.variable ?? "");

  return found
    ? ({
        kind: "variable",
        variableId: found.id
      } as Result)
    : fail(`No variable "${input.variable}" on this page.`);
};