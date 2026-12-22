import { z } from "zod";
import { touch } from "./creator-draft";
import { BUTTON_TOOLS } from "./creator-tools-buttons";
import { CONDITION_TOOLS } from "./creator-tools-conditions";
import { FOLDER_TOOLS } from "./creator-tools-folders";
import { IDENTITY_TOOLS } from "./creator-tools-identity";
import { OPTION_TOOLS } from "./creator-tools-options";
import { PAGE_TOOLS } from "./creator-tools-pages";
import { VARIABLE_TOOLS } from "./creator-tools-variables";
import type { CreatorTool, CreatorToolOutcome } from "./creator-tool-kit";
import type { CreatorDraft } from "./creator-types";

export type { CreatorTool, CreatorToolGroup, CreatorToolOutcome } from "./creator-tool-kit";

export const CREATOR_TOOLS: CreatorTool[] = [
  ...IDENTITY_TOOLS,
  ...OPTION_TOOLS,
  ...PAGE_TOOLS,
  ...BUTTON_TOOLS,
  ...FOLDER_TOOLS,
  ...VARIABLE_TOOLS,
  ...CONDITION_TOOLS
];

export const findCreatorTool = (name: string): CreatorTool | undefined => CREATOR_TOOLS.find((tool) => tool.name === name);

export const creatorToolSchema = (tool: CreatorTool): unknown => z.toJSONSchema(tool.input, { io: "input" });

const describeIssues = (error: z.ZodError): string => error.issues.map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`).join("; ");

export const runCreatorTool = (draft: CreatorDraft, name: string, input: unknown): CreatorToolOutcome => {
  const tool = findCreatorTool(name);

  if (!tool) return {
    error: `Unknown tool "${name}".`
  };

  const parsed = tool.input.safeParse(input);

  if (!parsed.success) return {
    error: describeIssues(parsed.error)
  };

  const outcome = tool.run(draft, parsed.data);
  return "error" in outcome ? outcome : { ...outcome, draft: touch(outcome.draft) };
};