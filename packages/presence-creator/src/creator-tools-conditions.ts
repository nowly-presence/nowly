import { SUPPORTED_LOCALES } from "@nowly/locales";
import { z } from "zod";
import { CONDITION_ACTIONS_MAX, CONDITION_VALUE_MAX_LENGTH, CONDITIONS_PER_PAGE_MAX, createCondition, createConditionAction } from "./creator-conditions";
import { PAGE_TEXT_MAX_LENGTH } from "./creator-schema";
import { defineTool, editPage, fail, textFor, variableIn } from "./creator-tool-kit";
import { CREATOR_CONDITION_OPERATORS, type CreatorConditionOperator, type CreatorConditionType } from "./creator-types";

const page = z.string().min(1).describe("Page id or name");
const OPERATORS = [...CREATOR_CONDITION_OPERATORS.text, ...CREATOR_CONDITION_OPERATORS.number, ...CREATOR_CONDITION_OPERATORS.boolean] as const;
const TYPES: CreatorConditionType[] = ["text", "number", "boolean"];

const typeOf = (operator: CreatorConditionOperator): CreatorConditionType =>
  TYPES.find((type) => (CREATOR_CONDITION_OPERATORS[type] as readonly string[]).includes(operator)) ?? "text";

const actionInput = z.discriminatedUnion("kind", [
  z.object({
    kind: z.enum(["details", "state", "imageText"]),
    text: z.string().max(PAGE_TEXT_MAX_LENGTH),
    locale: z.enum(SUPPORTED_LOCALES).optional()
  }),
  z.object({ kind: z.literal("hidePresence") })
]);

export const CONDITION_TOOLS = [
  defineTool({
    name: "add_condition",
    group: "conditions",
    description: "Adds a rule that changes what Discord shows when a variable matches. Add actions with add_condition_action.",
    input: z.object({
      page,
      variable: z.string().min(1),
      operator: z.enum(OPERATORS),
      value: z.string().max(CONDITION_VALUE_MAX_LENGTH).default(""),
      valueMax: z.string().max(CONDITION_VALUE_MAX_LENGTH).default("")
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        const found = variableIn(current, input.variable);

        if (!found) return fail(`No variable "${input.variable}" on this page.`);

        if (current.conditions.length >= CONDITIONS_PER_PAGE_MAX) return fail(`At most ${CONDITIONS_PER_PAGE_MAX} conditions per page.`);

        const condition = {
          ...createCondition(found.id),
          type: typeOf(input.operator),
          operator: input.operator,
          value: input.value,
          valueMax: input.valueMax
        };
        return {
          page: {
            ...current,
            conditions: [...current.conditions, condition]
          },
          summary: `${found.name} ${input.operator} (id ${condition.id})`
        };
      })
  }),
  defineTool({
    name: "add_condition_action",
    group: "conditions",
    description: "Adds an action run when the rule matches (or, with otherwise, when it does not).",
    input: z.object({
      page,
      condition: z.string().min(1).describe("Condition id"),
      action: actionInput,
      otherwise: z.boolean().default(false)
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        const found = current.conditions.find((condition) => condition.id === input.condition);

        if (!found) return fail(`No condition "${input.condition}" on this page.`);

        const list = input.otherwise ? found.elseActions : found.actions;

        if (list.length >= CONDITION_ACTIONS_MAX) return fail(`At most ${CONDITION_ACTIONS_MAX} actions.`);

        const base = createConditionAction(input.action.kind, current);
        const action = input.action.kind === "hidePresence" ? base : { ...base, text: textFor(draft, {}, input.action.text, input.action.locale) };
        const changed = input.otherwise ? { ...found, elseActions: [...list, action] } : { ...found, actions: [...list, action] };
        return {
          page: {
            ...current,
            conditions: current.conditions.map((condition) => (condition.id === found.id ? changed : condition))
          },
          summary: input.action.kind
        };
      })
  }),
  defineTool({
    name: "remove_condition",
    group: "conditions",
    description: "Deletes a rule and its actions.",
    input: z.object({
      page,
      condition: z.string().min(1).describe("Condition id")
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) =>
        current.conditions.some((condition) => condition.id === input.condition)
          ? {
              page: {
                ...current,
                conditions: current.conditions.filter((condition) => condition.id !== input.condition)
              },
              summary: input.condition
            }
          : fail(`No condition "${input.condition}" on this page.`)
      )
  })
];