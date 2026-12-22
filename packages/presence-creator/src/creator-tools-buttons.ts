import { SUPPORTED_LOCALES } from "@nowly/locales";
import { z } from "zod";
import { BUTTONS_MAX, createButton } from "./creator-draft";
import { BUTTON_LABEL_MAX_LENGTH, TEMPLATE_MAX_LENGTH } from "./creator-schema";
import { defineTool, editPage, fail, textFor, variableIn } from "./creator-tool-kit";
import type { CreatorButton, CreatorLink, CreatorPage } from "./creator-types";

const locale = z.enum(SUPPORTED_LOCALES).optional();
const page = z.string().min(1).describe("Page id or name");
const button = z.string().min(1).describe("Button id or position from 1");

export const linkInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("page") }),
  z.object({
    kind: z.literal("variable"),
    variable: z.string().min(1)
  }),
  z.object({
    kind: z.literal("custom"),
    template: z.string().max(TEMPLATE_MAX_LENGTH)
  })
]);

export const resolveLink = (current: CreatorPage, input: z.output<typeof linkInput>):
  | CreatorLink
  | {
      error: string;
    } => {
  if (input.kind !== "variable") return input;

  const found = variableIn(current, input.variable);

  return found ? { kind: "variable", variableId: found.id } : fail(`No variable "${input.variable}" on this page.`);
};

export const buttonIn = (current: CreatorPage, ref: string): CreatorButton | undefined =>
  current.buttons.find((entry) => entry.id === ref) ?? current.buttons[Number(ref) - 1];

export const BUTTON_TOOLS = [
  defineTool({
    name: "add_button",
    group: "pages",
    description: "Adds a button with a label and a link.",
    input: z.object({
      page,
      label: z.string().min(1).max(BUTTON_LABEL_MAX_LENGTH),
      link: linkInput.default({ kind: "page" }),
      locale
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        if (current.buttons.length >= BUTTONS_MAX) return fail(`At most ${BUTTONS_MAX} buttons.`);

        const link = resolveLink(current, input.link);

        if ("error" in link) return link;

        const added = {
          ...createButton(),
          label: textFor(draft, {}, input.label, input.locale),
          link
        };
        return {
          page: {
            ...current,
            buttons: [...current.buttons, added]
          },
          summary: `${input.label} (id ${added.id})`
        };
      })
  }),
  defineTool({
    name: "update_button",
    group: "pages",
    description: "Changes a button: its label in one locale (to translate it) and or its link.",
    input: z.object({
      page,
      button,
      label: z.string().min(1).max(BUTTON_LABEL_MAX_LENGTH).optional(),
      locale,
      link: linkInput.optional()
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        const found = buttonIn(current, input.button);

        if (!found) return fail(`No button "${input.button}" on this page.`);

        const link = input.link ? resolveLink(current, input.link) : found.link;

        if ("error" in link) return link;

        const changed = {
          ...found,
          label: input.label === undefined ? found.label : textFor(draft, found.label, input.label, input.locale),
          link
        };
        return {
          page: {
            ...current,
            buttons: current.buttons.map((entry) => (entry.id === found.id ? changed : entry))
          },
          summary: found.id
        };
      })
  }),
  defineTool({
    name: "remove_button",
    group: "pages",
    description: "Deletes a button. Condition actions that point to it are dropped.",
    input: z.object({ page, button }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        const found = buttonIn(current, input.button);

        if (!found) return fail(`No button "${input.button}" on this page.`);

        const targets = (action: { kind: string; buttonId?: string }) => action.buttonId === found.id;
        return {
          page: {
            ...current,
            buttons: current.buttons.filter((entry) => entry.id !== found.id),
            conditions: current.conditions.map((condition) => ({
              ...condition,
              actions: condition.actions.filter((action) => !targets(action)),
              elseActions: condition.elseActions.filter((action) => !targets(action))
            }))
          },
          summary: found.id
        };
      })
  })
];