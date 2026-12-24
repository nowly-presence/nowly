import { SUPPORTED_LOCALES } from "@nowly/locales";
import { z } from "zod";
import { toIdentifier } from "./creator-draft";
import { createChoice, createOption, OPTION_CHOICES_MAX, OPTION_TEXT_MAX_LENGTH, OPTION_TYPES, OPTION_VALUE_MAX_LENGTH, optionNameTaken, removeOption } from "./creator-options";
import { defineTool, fail, textFor } from "./creator-tool-kit";
import type { CreatorDraft, CreatorOption } from "./creator-types";

const option = z.string().min(1).describe("Option name or id");
const NAME_PATTERN = /^[a-z][a-zA-Z0-9]{0,31}$/;

const optionIn = (draft: CreatorDraft, ref: string): CreatorOption | undefined => draft.options.find((entry) => entry.id === ref || entry.name === ref);

export const OPTION_TOOLS = [
  defineTool({
    name: "update_option",
    group: "identity",
    description:
      "Changes an option. label, description and choice labels are written for locale (default: the base locale), so call it again with another locale to translate. choices replaces the list of a select option. Changing type resets its default, choices and range.",
    input: z.object({
      option,
      name: z.string().min(1).max(32).optional(),
      type: z.enum(OPTION_TYPES as [string, ...string[]]).optional(),
      locale: z.enum(SUPPORTED_LOCALES).optional(),
      label: z.string().max(OPTION_TEXT_MAX_LENGTH).optional(),
      description: z
        .string()
        .max(OPTION_TEXT_MAX_LENGTH * 2)
        .optional(),
      defaultValue: z.string().max(OPTION_VALUE_MAX_LENGTH).optional(),
      choices: z
        .array(
          z.object({
            value: z.string().min(1).max(OPTION_VALUE_MAX_LENGTH),
            label: z.string().max(OPTION_TEXT_MAX_LENGTH).optional()
          })
        )
        .min(2)
        .max(OPTION_CHOICES_MAX)
        .optional(),
      min: z.number().optional(),
      max: z.number().optional(),
      step: z.number().positive().optional()
    }),
    run: (draft, input) => {
      const found = optionIn(draft, input.option);

      if (!found) return fail(`No option "${input.option}".`);

      const retyped = input.type && input.type !== found.type ? createOption(input.type as CreatorOption["type"]) : null;
      let next: CreatorOption = retyped ? { ...retyped, id: found.id, name: found.name, label: found.label, description: found.description } : found;

      if (input.name !== undefined) {
        const name = toIdentifier(input.name);
        const renamed = { ...next, name };

        if (!NAME_PATTERN.test(name) || optionNameTaken(draft, renamed)) return fail(`"${input.name}" is not a free option name.`);

        next = renamed;
      }

      if (input.label !== undefined) next = {
        ...next,
        label: textFor(draft, next.label, input.label, input.locale)
      };

      if (input.description !== undefined) next = {
        ...next,
        description: textFor(draft, next.description, input.description, input.locale)
      };

      if (input.choices) {
        if (next.type !== "select") return fail("choices only applies to a select option.");

        next = {
          ...next,
          choices: input.choices.map((choice) => {
            const kept = next.choices.find((entry) => entry.value === choice.value);
            const base = kept ?? {
              ...createChoice(),
              value: choice.value
            };
            return choice.label === undefined ? base : { ...base, label: textFor(draft, base.label, choice.label, input.locale) };
          })
        };
      }

      next = {
        ...next,
        defaultValue: input.defaultValue ?? next.defaultValue,
        min: input.min ?? next.min,
        max: input.max ?? next.max,
        step: input.step ?? next.step
      };
      return {
        draft: {
          ...draft,
          options: draft.options.map((entry) => (entry.id === found.id ? next : entry))
        },
        summary: `${next.name} (${next.type})`
      };
    }
  }),
  defineTool({
    name: "remove_option",
    group: "identity",
    description: "Deletes an option.",
    input: z.object({ option }),
    run: (draft, input) => {
      const found = optionIn(draft, input.option);

      return found ? { draft: removeOption(draft, found.id), summary: found.name } : fail(`No option "${input.option}".`);
    }
  })
];