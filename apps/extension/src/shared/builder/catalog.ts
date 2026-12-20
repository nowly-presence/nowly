import { SUPPORTED_LOCALES } from "@nowly/locales";
import { CREATOR_TOOLS, creatorToolSchema } from "@nowly/presence-creator/creator-tools";
import type { CreatorStep } from "@nowly/presence-creator/creator-types";
import { z } from "zod";
import { OUTLINE_NODES_DEFAULT, OUTLINE_NODES_MAX } from "@/shared/creator/creator-outline";

export type AiToolGroup = "presences" | "identity" | "pages" | "variables" | "conditions" | "page";

export type AiToolScope = "list" | "edit" | "page";

export type AiToolEntry = {
  name: string;
  group: AiToolGroup;
  scope: AiToolScope;
  description: string;
  schema: unknown;
};

export const AI_TOOL_GROUPS: AiToolGroup[] = ["presences", "identity", "pages", "variables", "conditions", "page"];

const OPERATIONS_MAX = 50;
const SELECTOR_MAX = 300;

export const presenceId = z.string().min(1).describe("Draft id from list_presences");

export const operations = z
  .array(
    z.object({
      tool: z.string(),
      input: z.record(z.string(), z.unknown()).default({})
    })
  )
  .min(1)
  .max(OPERATIONS_MAX);

export const AI_PRESENCE_TOOLS = {
  get_started: {
    scope: "list",
    description: "Call this first. Returns what Nowly is, what you can build and the workflow to follow.",
    input: z.object({})
  },
  list_presences: {
    scope: "list",
    description: "Lists the presence drafts the user can edit, newest first.",
    input: z.object({})
  },
  get_presence: {
    scope: "list",
    description: "Returns a compact summary of one draft: identity, options, pages with their variables and conditions.",
    input: z.object({ presenceId })
  },
  create_presence: {
    scope: "edit",
    description: "Creates an empty draft. The name is optional.",
    input: z.object({
      name: z.string().optional(),
      locale: z.enum(SUPPORTED_LOCALES).default("en-US")
    })
  },
  stop_follow: {
    scope: "list",
    description:
      "Call this when you have finished a piece of work while the user is following you live. It releases the user's view and takes them to the review step of the draft, where they can check what you did. Call it once, at the end, then summarize.",
    input: z.object({ presenceId })
  },
  validate_presence: {
    scope: "list",
    description: "Runs the creator validation and returns the open issues.",
    input: z.object({ presenceId })
  },
  test_presence: {
    scope: "edit",
    description:
      "Runs the presence test on the real site: opens each testable page of the draft in a background tab and checks that its address matches and its elements are read. Returns the status of every page. You can run it as often as you want; run it before telling the user the presence is ready, because publishing requires a test.",
    input: z.object({ presenceId })
  },
  apply_ops: {
    scope: "edit",
    description: "Applies a list of edit tool calls atomically. Each op is { tool, input } without presenceId. Nothing changes if one fails.",
    input: z.object({
      presenceId,
      ops: operations
    })
  }
} as const;

export const AI_PAGE_TOOLS = {
  open_page: {
    description:
      "Opens an address in the tab you control and waits until it has loaded. Use it to visit the site you are building a presence for, and other pages of the same kind to check a selector. inspect_page and pick_element then work on this tab.",
    input: z.object({ url: z.url({ protocol: /^https?$/ }).max(2000) })
  },
  screenshot_page: {
    description:
      "Takes a screenshot of the tab you opened with open_page, or else the tab the user has open. open_page already returns one: use this after a click or a scroll to see the result.",
    input: z.object({})
  },
  click_element: {
    description:
      "Clicks the element matching a CSS selector on the tab you opened with open_page. Use it to close a cookie banner, a pop-up or a consent dialog that hides the page, never to buy, sign in, submit a form or change anything on the site. Take a screenshot afterwards.",
    input: z.object({ selector: z.string().min(1).max(SELECTOR_MAX) })
  },
  inspect_page: {
    description:
      "Reads a trimmed outline of the tab you opened with open_page, or else the tab the user has open: url without query, title, Open Graph meta and the visible text, image and link elements with a stable selector each. Never reads form fields.",
    input: z.object({ maxNodes: z.number().int().min(10).max(OUTLINE_NODES_MAX).default(OUTLINE_NODES_DEFAULT) })
  },
  pick_element: {
    description:
      "Tests a CSS selector on the tab you opened with open_page, or else the tab the user has open, and returns the value it reads. Use it before add_variable_from_element.",
    input: z.object({
      selector: z.string().min(1).max(SELECTOR_MAX),
      read: z.enum(["text", "image", "link"]).default("text")
    })
  }
} as const;

const withPresenceId = (schema: unknown): unknown => {
  const object = schema as {
    properties?: Record<string, unknown>;
    required?: string[];
  };
  return {
    ...object,
    properties: {
      presenceId: {
        type: "string",
        description: "Draft id from list_presences"
      },
      ...object.properties
    },
    required: ["presenceId", ...(object.required ?? [])]
  };
};

export const AI_CATALOG: AiToolEntry[] = [
  ...Object.entries(AI_PRESENCE_TOOLS).map(([name, tool]) => ({
    name,
    group: "presences" as const,
    scope: tool.scope,
    description: tool.description,
    schema: z.toJSONSchema(tool.input, { io: "input" })
  })),
  ...CREATOR_TOOLS.map((tool) => ({
    name: tool.name,
    group: tool.group,
    scope: "edit" as const,
    description: tool.description,
    schema: withPresenceId(creatorToolSchema(tool))
  })),
  ...Object.entries(AI_PAGE_TOOLS).map(([name, tool]) => ({
    name,
    group: "page" as const,
    scope: "page" as const,
    description: tool.description,
    schema: z.toJSONSchema(tool.input, { io: "input" })
  }))
];

const STEP_BY_GROUP: Partial<Record<AiToolGroup, CreatorStep>> = {
  identity: "identity",
  pages: "pages",
  variables: "pages",
  conditions: "pages"
};

const STEP_BY_TOOL: Record<string, CreatorStep> = {
  add_option: "options",
  set_locales: "language",
  stop_follow: "review"
};

export type AiFocus = {
  presenceId: string;
  step: CreatorStep;
  page: string;
};

const textOf = (value: unknown): string => (typeof value === "string" ? value : "");

const recordOf = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? (value as Record<string, unknown>) : {});

export const focusOf = (tool: string, raw: unknown): AiFocus | null => {
  const input = recordOf(raw);
  const ops = Array.isArray(input.ops) ? input.ops : [];
  const last = tool === "apply_ops" ? recordOf(ops.at(-1)) : { tool, input };
  const name = textOf(last.tool);
  const args = recordOf(last.input);
  const entry = AI_CATALOG.find((candidate) => candidate.name === name);
  const step = STEP_BY_TOOL[name] ?? (entry ? STEP_BY_GROUP[entry.group] : undefined);
  const presence = textOf(input.presenceId);

  if (!step || !presence) return null;

  return {
    presenceId: presence,
    step,
    page: textOf(args.page) || (name === "add_page" ? textOf(args.name) : "")
  };
};