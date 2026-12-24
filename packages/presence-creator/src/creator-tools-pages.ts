import { SUPPORTED_LOCALES } from "@nowly/locales";
import { z } from "zod";
import { missingVariables } from "./creator-activity";
import { createPage, creatorId, EXTRA_PATHS_MAX } from "./creator-draft";
import { PAGE_NAME_MAX_LENGTH, PAGE_TEXT_MAX_LENGTH, PAGES_MAX, PATH_MAX_LENGTH, TEMPLATE_MAX_LENGTH } from "./creator-schema";
import { defineTool, editPage, fail, knownVariables, pageIndex, textFor, variableIn } from "./creator-tool-kit";
import type { CreatorImage, CreatorPage, CreatorSmallImage } from "./creator-types";

const locale = z.enum(SUPPORTED_LOCALES).optional();
const page = z.string().min(1).describe("Page id or name");
const matchMode = z.enum(["any", "equals", "startsWith", "contains", "pattern", "regex"]);
const activityType = z.enum(["watching", "listening", "playing", "competing"]);
const path = z.string().max(PATH_MAX_LENGTH);

export const imageInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("logo") }),
  z.object({
    kind: z.literal("variable"),
    variable: z.string().min(1)
  }),
  z.object({
    kind: z.literal("custom"),
    template: z.string().max(TEMPLATE_MAX_LENGTH)
  })
]);

const smallImageInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("none") }),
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

const newIds = (source: CreatorPage): CreatorPage => {
  let json = JSON.stringify({
    ...source,
    id: creatorId()
  });
  const ids = [
    ...source.variables.map((variable) => variable.id),
    ...source.buttons.map((button) => button.id),
    ...source.conditions.flatMap((condition) => [
      condition.id,
      ...condition.actions.map((action) => action.id),
      ...condition.elseActions.map((action) => action.id)
    ])
  ];

  for (const id of ids) json = json.replaceAll(`"${id}"`, `"${creatorId()}"`);

  return JSON.parse(json);
};

const lineTool = (line: "details" | "state", description: string) =>
  defineTool({
    name: `set_page_${line}`,
    group: "pages",
    description,
    input: z.object({
      page,
      value: z.string().max(PAGE_TEXT_MAX_LENGTH),
      locale
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        const missing = missingVariables(input.value, knownVariables(draft, current));

        return missing.length > 0
          ? fail(`Unknown variables: ${missing.join(", ")}. Create them first.`)
          : {
              page: {
                ...current,
                [line]: textFor(draft, current[line], input.value, input.locale)
              },
              summary: input.value
            };
      })
  });

export const PAGE_TOOLS = [
  defineTool({
    name: "add_page",
    group: "pages",
    description: "Adds a page: which addresses it matches and what Discord shows. Catch-all pages (mode any) stay last.",
    input: z.object({
      name: z.string().min(1).max(PAGE_NAME_MAX_LENGTH),
      mode: matchMode.default("startsWith"),
      path: path.default("/"),
      activityType: activityType.optional()
    }),
    run: (draft, input) => {
      if (draft.pages.length >= PAGES_MAX) return fail(`At most ${PAGES_MAX} pages.`);

      if (pageIndex(draft, input.name) >= 0) return fail(`A page named "${input.name}" exists.`);

      const created = createPage(input.name.trim(), input.path);
      const next = {
        ...created,
        match: {
          ...created.match,
          mode: input.mode
        },
        activityType: input.activityType ?? created.activityType
      };
      return {
        draft: {
          ...draft,
          pages: [...draft.pages, next]
        },
        summary: `${next.name}, ${input.mode} ${input.path}`
      };
    }
  }),
  defineTool({
    name: "edit_page",
    group: "pages",
    description: "Renames a page or changes its activity type or timestamps (media: the video or track progress, elapsed: time spent on the page).",
    input: z.object({
      page,
      name: z.string().min(1).max(PAGE_NAME_MAX_LENGTH).optional(),
      activityType: activityType.optional(),
      timestamps: z.enum(["media", "elapsed"]).optional()
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => ({
        page: {
          ...current,
          name: input.name?.trim() ?? current.name,
          activityType: input.activityType ?? current.activityType,
          timestamps: input.timestamps ?? current.timestamps
        },
        summary: current.name
      }))
  }),
  defineTool({
    name: "delete_page",
    group: "pages",
    description: "Deletes a page from the draft.",
    input: z.object({ page }),
    run: (draft, input) => {
      const index = pageIndex(draft, input.page);

      return index < 0
        ? fail(`No page "${input.page}".`)
        : {
            draft: {
              ...draft,
              pages: draft.pages.filter((_, position) => position !== index)
            },
            summary: draft.pages[index].name
          };
    }
  }),
  defineTool({
    name: "duplicate_page",
    group: "pages",
    description: "Copies a page with its variables and conditions.",
    input: z.object({ page }),
    run: (draft, input) => {
      const index = pageIndex(draft, input.page);

      if (index < 0) return fail(`No page "${input.page}".`);

      if (draft.pages.length >= PAGES_MAX) return fail(`At most ${PAGES_MAX} pages.`);

      const source = draft.pages[index];
      const copy = {
        ...newIds(source),
        name: `${source.name} copy`.slice(0, PAGE_NAME_MAX_LENGTH)
      };
      return {
        draft: {
          ...draft,
          pages: [...draft.pages.slice(0, index + 1), copy, ...draft.pages.slice(index + 1)]
        },
        summary: copy.name
      };
    }
  }),
  defineTool({
    name: "set_page_match",
    group: "pages",
    description: "Sets how the page address is matched.",
    input: z.object({
      page,
      mode: matchMode,
      path,
      extraPaths: z.array(path).max(EXTRA_PATHS_MAX).optional()
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => ({
        page: {
          ...current,
          match: {
            mode: input.mode,
            path: input.path,
            extraPaths: input.extraPaths ?? current.match.extraPaths
          }
        },
        summary: `${input.mode} ${input.path}`
      }))
  }),
  lineTool("details", "Sets the first line Discord shows. Accepts {variable} tokens."),
  lineTool("state", "Sets the second line Discord shows. Accepts {variable} tokens."),
  defineTool({
    name: "set_page_large_image",
    group: "pages",
    description: "Picks the large image: the logo, a variable read from the page, or a custom template.",
    input: z.object({
      page,
      image: imageInput
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        if (input.image.kind !== "variable") return {
          page: {
            ...current,
            largeImage: input.image
          },
          summary: input.image.kind
        };

        const found = variableIn(current, input.image.variable);

        return found
          ? {
              page: {
                ...current,
                largeImage: {
                  kind: "variable",
                  variableId: found.id
                } satisfies CreatorImage
              },
              summary: found.name
            }
          : fail(`No variable "${input.image.variable}" on this page.`);
      })
  }),
  defineTool({
    name: "set_page_small_image",
    group: "pages",
    description:
      "Picks the small image, the round badge at the bottom right of the large image: the presence icon, a variable read from the page, a custom template, or none to remove it.",
    input: z.object({
      page,
      image: smallImageInput
    }),
    run: (draft, input) =>
      editPage(draft, input.page, (current) => {
        const { image } = input;

        if (image.kind === "none") return {
          page: {
            ...current,
            smallImage: undefined
          },
          summary: "none"
        };
        if (image.kind !== "variable") return {
          page: {
            ...current,
            smallImage: image
          },
          summary: image.kind
        };

        const found = variableIn(current, image.variable);

        return found
          ? {
              page: {
                ...current,
                smallImage: {
                  kind: "variable",
                  variableId: found.id
                } satisfies CreatorSmallImage
              },
              summary: found.name
            }
          : fail(`No variable "${image.variable}" on this page.`);
      })
  })
];