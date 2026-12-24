import { SUPPORTED_LOCALES } from "@nowly/locales";
import { z } from "zod";
import { CONDITION_ACTIONS_MAX, CONDITION_CHECKS_MAX, CONDITION_VALUE_MAX_LENGTH, CONDITIONS_PER_PAGE_MAX, createCondition, createConditionAction, createConditionCheck } from "./creator-conditions";
import { PAGE_TEXT_MAX_LENGTH, TEMPLATE_MAX_LENGTH } from "./creator-schema";
import { buttonIn, linkInput, resolveLink } from "./creator-tools-buttons";
import { imageInput } from "./creator-tools-pages";
import { defineTool, editPage, fail, resolveRef, textFor, variableIn } from "./creator-tool-kit";
import { CREATOR_CONDITION_OPERATORS, type CreatorCondition, type CreatorConditionAction, type CreatorConditionOperator, type CreatorConditionType, type CreatorImage, type CreatorPage, type CreatorSmallImage } from "./creator-types";

const page = z.string().min(1).describe("Page id or name");
const conditionId = z.string().min(1).describe("Condition id");
const OPERATORS = [...CREATOR_CONDITION_OPERATORS.text, ...CREATOR_CONDITION_OPERATORS.number, ...CREATOR_CONDITION_OPERATORS.boolean] as const;
const TYPES: CreatorConditionType[] = ["text", "number", "boolean"];
const locale = z.enum(SUPPORTED_LOCALES).optional();
const activityType = z.enum(["watching", "listening", "playing", "competing"]);
const text = z.string().max(PAGE_TEXT_MAX_LENGTH);
const button = z.string().min(1).describe("Button id or position from 1");

const typeOf = (operator: CreatorConditionOperator): CreatorConditionType =>
  TYPES.find((type) => (CREATOR_CONDITION_OPERATORS[type] as readonly string[]).includes(operator)) ?? "text";

const smallImageInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("icon") }),
  z.object({
    kind: z.literal("variable"),
    variable: z.string().min(1)
  }),
  z.object({
    kind: z.literal("custom"),
    template: z.string().max(TEMPLATE_MAX_LENGTH)
  })
]);

const actionInput = z.discriminatedUnion("kind", [
  z.object({
    kind: z.enum(["details", "state", "imageText"]),
    text,
    locale
  }),
  z.object({
    kind: z.literal("activityName"),
    text,
    locale,
    activityType: activityType.optional().describe("Omit to keep the page activity type")
  }),
  z.object({
    kind: z.literal("largeImage"),
    image: imageInput
  }),
  z.object({
    kind: z.literal("smallImage"),
    image: smallImageInput
  }),
  z.object({
    kind: z.literal("activityType"),
    activityType
  }),
  z.object({
    kind: z.literal("timestamps"),
    timestamps: z.enum(["media", "elapsed"])
  }),
  z.object({
    kind: z.literal("hideButton"),
    button
  }),
  z.object({
    kind: z.literal("buttonLabel"),
    button,
    text: z.string().max(PAGE_TEXT_MAX_LENGTH),
    locale
  }),
  z.object({
    kind: z.literal("buttonLink"),
    button,
    link: linkInput
  }),
  z.object({ kind: z.literal("hidePresence") })
]);

const buildAction = (draft: Parameters<typeof textFor>[0], current: CreatorPage, input: z.output<typeof actionInput>):
  | CreatorConditionAction
  | {
      error: string;
    } => {
  const base = createConditionAction(input.kind, current);

  switch (input.kind) {
    case "details":
    case "state":
    case "imageText":
      return {
        ...base,
        text: textFor(draft, {}, input.text, input.locale)
      } as CreatorConditionAction;
    case "activityName":
      return {
        ...base,
        text: textFor(draft, {}, input.text, input.locale),
        activityType: input.activityType
      } as CreatorConditionAction;
    case "largeImage": {
      const image = resolveRef<CreatorImage>(current, input.image);

      return "error" in image ? image : ({ ...base, image } as CreatorConditionAction);
    }
    case "smallImage": {
      const image = resolveRef<CreatorSmallImage>(current, input.image);

      return "error" in image ? image : ({ ...base, image } as CreatorConditionAction);
    }
    case "activityType":
      return {
        ...base,
        activityType: input.activityType
      } as CreatorConditionAction;
    case "timestamps":
      return {
        ...base,
        timestamps: input.timestamps
      } as CreatorConditionAction;
    case "hideButton":
    case "buttonLabel":
    case "buttonLink": {
      const target = buttonIn(current, input.button);

      if (!target) return fail(`No button "${input.button}" on this page.`);

      if (input.kind === "hideButton") return {
        ...base,
        buttonId: target.id
      } as CreatorConditionAction;

      if (input.kind === "buttonLabel") return {
        ...base,
        buttonId: target.id,
        text: textFor(draft, {}, input.text, input.locale)
      } as CreatorConditionAction;

      const link = resolveLink(current, input.link);

      return "error" in link
        ? link
        : ({
            ...base,
            buttonId: target.id,
            link
          } as CreatorConditionAction);
    }
    case "hidePresence":
      return base;
  }
};

const editCondition = (
  draft: Parameters<typeof textFor>[0],
  pageRef: string,
  conditionRef: string,
  change: (
    condition: CreatorCondition,
    current: CreatorPage
  ) =>
    | {
        condition: CreatorCondition;
        summary: string;
      }
    | {
        error: string;
      }
) =>
  editPage(draft, pageRef, (current) => {
    const found = current.conditions.find((condition) => condition.id === conditionRef);

    if (!found) return fail(`No condition "${conditionRef}" on this page.`);

    const changed = change(found, current);

    return "error" in changed
      ? changed
      : {
          page: {
            ...current,
            conditions: current.conditions.map((condition) => (condition.id === found.id ? changed.condition : condition))
          },
          summary: changed.summary
        };
  });

const checkInput = {
  variable: z.string().min(1),
  operator: z.enum(OPERATORS),
  value: z.string().max(CONDITION_VALUE_MAX_LENGTH).default(""),
  valueMax: z.string().max(CONDITION_VALUE_MAX_LENGTH).default("")
};

export const CONDITION_TOOLS = [
  defineTool({
    name: "add_condition",
    group: "conditions",
    description:
      "Adds a rule that changes what Discord shows when a variable matches. Add actions with add_condition_action, more checks with add_condition_check.",
    input: z.object({
      page,
      ...checkInput,
      join: z.enum(["and", "or"]).default("and").describe("How several checks combine")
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
          valueMax: input.valueMax,
          join: input.join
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
    name: "update_condition",
    group: "conditions",
    description: "Changes the first check of a rule (variable, operator, value) and or how its checks combine (join).",
    input: z.object({
      page,
      condition: conditionId,
      variable: z.string().min(1).optional(),
      operator: z.enum(OPERATORS).optional(),
      value: z.string().max(CONDITION_VALUE_MAX_LENGTH).optional(),
      valueMax: z.string().max(CONDITION_VALUE_MAX_LENGTH).optional(),
      join: z.enum(["and", "or"]).optional()
    }),
    run: (draft, input) =>
      editCondition(draft, input.page, input.condition, (found, current) => {
        const variable = input.variable ? variableIn(current, input.variable) : undefined;

        if (input.variable && !variable) return fail(`No variable "${input.variable}" on this page.`);

        const operator = input.operator ?? found.operator;
        return {
          condition: {
            ...found,
            variableId: variable?.id ?? found.variableId,
            type: typeOf(operator),
            operator,
            value: input.value ?? found.value,
            valueMax: input.valueMax ?? found.valueMax,
            join: input.join ?? found.join
          },
          summary: found.id
        };
      })
  }),
  defineTool({
    name: "add_condition_check",
    group: "conditions",
    description: "Adds one more check to a rule. They combine with the rule join (and, or).",
    input: z.object({
      page,
      condition: conditionId,
      ...checkInput
    }),
    run: (draft, input) =>
      editCondition(draft, input.page, input.condition, (found, current) => {
        const variable = variableIn(current, input.variable);

        if (!variable) return fail(`No variable "${input.variable}" on this page.`);

        if (found.extraChecks.length + 1 >= CONDITION_CHECKS_MAX) return fail(`At most ${CONDITION_CHECKS_MAX} checks per rule.`);

        return {
          condition: {
            ...found,
            extraChecks: [
              ...found.extraChecks,
              {
                ...createConditionCheck(variable.id),
                type: typeOf(input.operator),
                operator: input.operator,
                value: input.value,
                valueMax: input.valueMax
              }
            ]
          },
          summary: `${variable.name} ${input.operator}`
        };
      })
  }),
  defineTool({
    name: "remove_condition_check",
    group: "conditions",
    description: "Removes an extra check of a rule (position from 1 among the extra checks; the first check is changed with update_condition).",
    input: z.object({
      page,
      condition: conditionId,
      index: z.number().int().min(1)
    }),
    run: (draft, input) =>
      editCondition(draft, input.page, input.condition, (found) =>
        found.extraChecks[input.index - 1]
          ? {
              condition: {
                ...found,
                extraChecks: found.extraChecks.filter((_, position) => position !== input.index - 1)
              },
              summary: String(input.index)
            }
          : fail(`No extra check ${input.index}.`)
      )
  }),
  defineTool({
    name: "add_condition_action",
    group: "conditions",
    description:
      "Adds an action run when the rule matches (or, with otherwise, when it does not): change details, state, imageText, activityName, largeImage, smallImage, activityType, timestamps, hide or relabel or relink a button, or hidePresence.",
    input: z.object({
      page,
      condition: conditionId,
      action: actionInput,
      otherwise: z.boolean().default(false)
    }),
    run: (draft, input) =>
      editCondition(draft, input.page, input.condition, (found, current) => {
        const list = input.otherwise ? found.elseActions : found.actions;

        if (list.length >= CONDITION_ACTIONS_MAX) return fail(`At most ${CONDITION_ACTIONS_MAX} actions.`);

        const action = buildAction(draft, current, input.action);

        if ("error" in action) return action;

        return {
          condition: input.otherwise ? { ...found, elseActions: [...list, action] } : { ...found, actions: [...list, action] },
          summary: `${input.action.kind} (id ${action.id})`
        };
      })
  }),
  defineTool({
    name: "remove_condition_action",
    group: "conditions",
    description: "Removes an action of a rule by its id.",
    input: z.object({
      page,
      condition: conditionId,
      action: z.string().min(1).describe("Action id")
    }),
    run: (draft, input) =>
      editCondition(draft, input.page, input.condition, (found) =>
        [...found.actions, ...found.elseActions].some((action) => action.id === input.action)
          ? {
              condition: {
                ...found,
                actions: found.actions.filter((action) => action.id !== input.action),
                elseActions: found.elseActions.filter((action) => action.id !== input.action)
              },
              summary: input.action
            }
          : fail(`No action "${input.action}" on this rule.`)
      )
  }),
  defineTool({
    name: "remove_condition",
    group: "conditions",
    description: "Deletes a rule and its actions.",
    input: z.object({
      page,
      condition: conditionId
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