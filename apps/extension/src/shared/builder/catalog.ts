import { SUPPORTED_LOCALES } from "@nowly/locales";
import { CREATOR_TOOLS, creatorToolSchema } from "@nowly/presence-creator/creator-tools";
import type { CreatorStep } from "@nowly/presence-creator/creator-types";
import { isActivityIconColor, isActivityIconKey } from "@nowly/shared/activity-icons";
import { z } from "zod";
import { CUSTOM_BUTTON_LABEL_MAX_LENGTH, CUSTOM_BUTTONS_MAX, CUSTOM_COUNTDOWN_MAX_MINUTES, CUSTOM_COUNTDOWN_MIN_MINUTES, CUSTOM_TEXT_MAX_LENGTH } from "@/shared/custom-activity";
import { OUTLINE_NODES_DEFAULT, OUTLINE_NODES_MAX } from "@/shared/creator/creator-outline";

export type AiToolGroup = "presences" | "activities" | "identity" | "pages" | "variables" | "conditions" | "page";

export type AiToolScope = "list" | "edit" | "page";

export type AiToolEntry = {
  name: string;
  group: AiToolGroup;
  scope: AiToolScope;
  description: string;
  schema: unknown;
};

export const AI_TOOL_GROUPS: AiToolGroup[] = ["presences", "activities", "identity", "pages", "variables", "conditions", "page"];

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
    description:
      "Returns the whole draft: identity, texts in every locale, features, options, folders and every page with its variables, texts, images, buttons and conditions with their ids. Images are reported as present or not.",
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
  set_presence_image: {
    scope: "edit",
    description:
      "Sets the presence thumbnail (1920x1080), logo (300x300) or icon (128x128, transparent png recommended) from an https image address (png, jpeg or webp), resized for you. Omit url to remove the image. This never confirms the thumbnail rights: the user does that themselves.",
    input: z.object({
      presenceId,
      kind: z.enum(["thumbnail", "logo", "icon"]),
      url: z
        .url({ protocol: /^https$/ })
        .max(2000)
        .optional()
    })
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

const URL_MAX = 2000;

const activityImage = z.union([
  z.object({ kind: z.literal("none") }),
  z.object({
    kind: z.literal("url"),
    url: z.string().max(URL_MAX).describe("https image address")
  }),
  z.object({
    kind: z.literal("icon"),
    icon: z.string().refine(isActivityIconKey).describe("Icon key such as gamepad, music, code, book, brush, film, coffee, rocket"),
    color: z.string().refine(isActivityIconColor).describe("One of the Nowly icon colours, such as #0891b2")
  })
]);

const activityText = z.string().max(CUSTOM_TEXT_MAX_LENGTH);

const activityFields = z.object({
  name: activityText.describe("Title shown on Discord, 2 to 128 characters"),
  type: z
    .union([
      z.literal(0),
      z.literal(2),
      z.literal(3),
      z.literal(5)
    ])
    .describe("0 Playing, 2 Listening, 3 Watching, 5 Competing"),
  details: activityText.describe("First line, optional, 2 to 128 characters"),
  state: activityText.describe("Second line, optional, 2 to 128 characters"),
  largeImage: activityImage,
  largeText: activityText.describe("Text shown when hovering the large image"),
  smallImage: activityImage,
  smallText: activityText.describe("Text shown when hovering the small image"),
  timestamp: z.union([
    z.object({ mode: z.literal("elapsed") }),
    z.object({
      mode: z.literal("countdown"),
      minutes: z.number().min(CUSTOM_COUNTDOWN_MIN_MINUTES).max(CUSTOM_COUNTDOWN_MAX_MINUTES)
    })
  ]),
  buttons: z
    .array(
      z.object({
        label: z.string().max(CUSTOM_BUTTON_LABEL_MAX_LENGTH),
        url: z.string().max(URL_MAX).describe("https address")
      })
    )
    .max(CUSTOM_BUTTONS_MAX),
  detectionUrl: z.string().max(URL_MAX).describe("Address that turns the activity on by itself while the site is open, optional"),
  discordAppId: z.string().max(20).describe("Discord application id, optional")
});

export const activityId = z.string().min(1).describe("Activity id from list_activities");

export const AI_ACTIVITY_TOOLS = {
  list_activities: {
    scope: "list",
    description: "Lists the custom activities of the user: a text and images shown on their Discord profile only, without any site detection by Nowly.",
    input: z.object({})
  },
  get_activity: {
    scope: "list",
    description: "Returns one custom activity with all its fields.",
    input: z.object({ activityId })
  },
  create_activity: {
    scope: "edit",
    description:
      "Creates a custom activity. Only name is required; images default to a random icon. Use update_activity afterwards to refine it. The user turns it on and shares it themselves.",
    input: activityFields.partial().required({ name: true })
  },
  update_activity: {
    scope: "edit",
    description: "Changes some fields of a custom activity. Send only the fields to change; buttons replaces the whole list.",
    input: activityFields.partial().extend({ activityId })
  },
  set_activity_active: {
    scope: "edit",
    description: "Turns a custom activity on or off on the user's Discord profile (the Show on Discord switch). Only one activity can be on at a time.",
    input: z.object({
      activityId,
      active: z.boolean()
    })
  },
  delete_activity: {
    scope: "edit",
    description: "Deletes a custom activity for good. Fails if it is published: the user unpublishes it first.",
    input: z.object({ activityId })
  },
  validate_activity: {
    scope: "list",
    description: "Checks a custom activity and returns the fields that are invalid.",
    input: z.object({ activityId })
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
  ...Object.entries(AI_ACTIVITY_TOOLS).map(([name, tool]) => ({
    name,
    group: "activities" as const,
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
  update_option: "options",
  remove_option: "options",
  set_browsing_fallback: "pages",
  set_discord_app_id: "identity",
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