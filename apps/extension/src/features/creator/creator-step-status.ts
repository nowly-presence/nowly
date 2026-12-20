import { textIn } from "@nowly/presence-creator/creator-draft";
import { writtenLocales } from "@nowly/presence-creator/creator-files";
import type { CreatorDraft, CreatorStep } from "@nowly/presence-creator/creator-types";
import { issuesForStep, type CreatorIssue } from "@nowly/presence-creator/creator-validation";

export type StepStatus = "toFix" | "complete" | "empty" | "partial";

export const stepStatus = (draft: CreatorDraft, issues: CreatorIssue[], step: CreatorStep): StepStatus => {
  if (issuesForStep(issues, step).length > 0) return "toFix";
  if (step === "options" && draft.options.length === 0) return "empty";
  if (step === "identity" && writtenLocales(draft).some((locale) => !textIn(draft.longDescription, locale))) return "partial";

  return "complete";
};