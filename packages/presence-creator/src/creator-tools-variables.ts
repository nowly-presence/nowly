import { z } from "zod";
import { addVariable, createVariable, removeVariable, renameVariable, toIdentifier, unusedVariables } from "./creator-draft";
import { SAMPLE_MAX_LENGTH, SELECTOR_MAX_LENGTH, stepSchema, VARIABLES_PER_PAGE_MAX } from "./creator-schema";
import { defineTool, editPage, fail, variableIn } from "./creator-tool-kit";
import { TEXT_STEPS_MAX } from "./creator-text-steps";
import type { CreatorPage, CreatorSource } from "./creator-types";

const page = z.string().min(1).describe("Page id or name");
const name = z.string().min(1).max(32).describe("Variable name, used as {name} in texts");
const sample = z.string().max(SAMPLE_MAX_LENGTH).optional();

const addSourced = (current: CreatorPage, variableName: string, source: CreatorSource, example?: string) => {
  if (current.variables.length >= VARIABLES_PER_PAGE_MAX) return fail(`At most ${VARIABLES_PER_PAGE_MAX} variables per page.`);

  if (!toIdentifier(variableName)) return fail(`"${variableName}" cannot become a variable name.`);

  const added = addVariable(current, createVariable(variableName, source, example));
  return {
    page: added.page,
    summary: `{${added.variable.name}}`
  };
};

export const VARIABLE_TOOLS = [
  defineTool({
    name: "add_variable_from_element",
    group: "variables",
    description: "Creates a variable read from a page element by CSS selector. Test the selector with pick_element first. Never rely on the text it reads.",
    input: z.object({
      page,
      name,
      selector: z.string().min(1).max(SELECTOR_MAX_LENGTH),
      read: z.enum(["text", "image", "link"]).default("text"),
      sample
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) =>
        addSourced(
          current,
          input.name,
          {
            kind: "element",
            selector: input.selector,
            read: input.read
          },
          input.sample
        )
      )
  }),
  defineTool({
    name: "add_variable_from_meta",
    group: "variables",
    description: "Creates a variable read from an Open Graph tag.",
    input: z.object({
      page,
      name,
      property: z.enum(["og:title", "og:description", "og:image"]),
      sample
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) =>
        addSourced(
          current,
          input.name,
          {
            kind: "meta",
            property: input.property
          },
          input.sample
        )
      )
  }),
  defineTool({
    name: "add_variable_from_address",
    group: "variables",
    description: "Creates a variable from an address path segment (index from 0) or from a query parameter. Give segment or query, not both.",
    input: z
      .object({
        page,
        name,
        segment: z.number().int().min(0).max(20).optional(),
        query: z.string().min(1).max(64).optional(),
        sample
      })
      .refine((value) => (value.segment === undefined) !== (value.query === undefined), "Give exactly one of segment or query"),
    run: (draft, input) =>
      editPage(draft, input.page, (current) =>
        addSourced(
          current,
          input.name,
          input.query === undefined ? { kind: "addressSegment", index: input.segment ?? 0 } : { kind: "addressQuery", name: input.query },
          input.sample
        )
      )
  }),
  defineTool({
    name: "add_variable_derived",
    group: "variables",
    description: "Creates a variable derived from another one with text steps (split, before, after, between, replace, regex, trim...).",
    input: z.object({
      page,
      name,
      from: z.string().min(1).describe("Source variable name or id"),
      steps: z.array(stepSchema).min(1).max(TEXT_STEPS_MAX),
      sample
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        const source = variableIn(current, input.from);

        return source
          ? addSourced(
              current,
              input.name,
              {
                kind: "derived",
                from: source.id,
                steps: input.steps
              },
              input.sample
            )
          : fail(`No variable "${input.from}" on this page.`);
      })
  }),
  defineTool({
    name: "add_variable_from_page",
    group: "variables",
    description: "Creates a variable from the page itself: its address (url), the browser tab title (tabTitle) or the media being played (playing).",
    input: z.object({
      page,
      name,
      from: z.enum(["url", "tabTitle", "playing"]),
      sample
    }),
    run: (draft, input) => editPage(draft, input.page, (current) => addSourced(current, input.name, { kind: input.from }, input.sample))
  }),
  defineTool({
    name: "update_variable",
    group: "variables",
    description:
      "Changes how a variable is read, keeping its name and its uses. Send only what applies to its source: selector and read (element), property (meta), segment or query (address), steps (derived), and sample for any.",
    input: z.object({
      page,
      variable: z.string().min(1),
      sample: z.string().max(SAMPLE_MAX_LENGTH).optional(),
      selector: z.string().min(1).max(SELECTOR_MAX_LENGTH).optional(),
      read: z.enum(["text", "image", "link"]).optional(),
      property: z.enum(["og:title", "og:description", "og:image"]).optional(),
      segment: z.number().int().min(0).max(20).optional(),
      query: z.string().min(1).max(64).optional(),
      steps: z.array(stepSchema).min(1).max(TEXT_STEPS_MAX).optional()
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        const found = variableIn(current, input.variable);

        if (!found) return fail(`No variable "${input.variable}" on this page.`);

        const { source } = found;
        let next: CreatorSource = source;

        if (source.kind === "element")
          next = {
            ...source,
            selector: input.selector ?? source.selector,
            read: input.read ?? source.read
          };
        else if (source.kind === "meta")
          next = {
            ...source,
            property: input.property ?? source.property
          };
        else if (source.kind === "addressSegment" && input.query === undefined)
          next = {
            ...source,
            index: input.segment ?? source.index
          };
        else if (source.kind === "addressQuery" && input.segment === undefined)
          next = {
            ...source,
            name: input.query ?? source.name
          };
        else if (source.kind === "derived") next = {
          ...source,
          steps: input.steps ?? source.steps
        };

        const changed = {
          ...found,
          source: next,
          sample: input.sample ?? found.sample
        };
        return {
          page: {
            ...current,
            variables: current.variables.map((entry) => (entry.id === found.id ? changed : entry))
          },
          summary: found.name
        };
      })
  }),
  defineTool({
    name: "rename_variable",
    group: "variables",
    description: "Renames a variable and updates every {reference} to it.",
    input: z.object({
      page,
      variable: z.string().min(1),
      name
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        const found = variableIn(current, input.variable);

        if (!found) return fail(`No variable "${input.variable}" on this page.`);

        const renamed = renameVariable(current, found.id, toIdentifier(input.name));
        return {
          page: renamed,
          summary: `${found.name} to ${variableIn(renamed, found.id)?.name ?? found.name}`
        };
      })
  }),
  defineTool({
    name: "remove_variable",
    group: "variables",
    description: "Removes a variable that nothing uses.",
    input: z.object({
      page,
      variable: z.string().min(1)
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        const found = variableIn(current, input.variable);

        if (!found) return fail(`No variable "${input.variable}" on this page.`);

        return unusedVariables(current).some((entry) => entry.id === found.id)
          ? { page: removeVariable(current, found.id), summary: found.name }
          : fail(`{${found.name}} is still used. Remove its uses first.`);
      })
  })
];