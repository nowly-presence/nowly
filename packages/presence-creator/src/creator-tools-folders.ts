import { z } from "zod";
import { arrangePages, createFolder, FOLDER_NAME_MAX_LENGTH, FOLDERS_MAX, moveInPageTree, movePageToFolder } from "./creator-draft";
import { defineTool, fail, pageIndex } from "./creator-tool-kit";
import type { CreatorDraft, CreatorFolder } from "./creator-types";

const folder = z.string().min(1).describe("Folder id or name");
const page = z.string().min(1).describe("Page id or name");
const name = z.string().min(1).max(FOLDER_NAME_MAX_LENGTH);
const place = z.enum(["before", "after"]);

const findFolder = (draft: CreatorDraft, ref: string): CreatorFolder | undefined =>
  draft.folders.find((entry) => entry.id === ref) ?? draft.folders.find((entry) => entry.name.toLowerCase() === ref.trim().toLowerCase());

const noFolder = (ref: string) => fail(`No folder "${ref}". Use the folder id or name from get_presence.`);

export const FOLDER_TOOLS = [
  defineTool({
    name: "add_folder",
    group: "pages",
    description:
      "Creates a folder to group pages in the pages list. Pass pages to move them into it right away. Folders only organise the list: they do not change which page matches.",
    input: z.object({
      name,
      pages: z.array(page).optional()
    }),
    run: (draft, input) => {
      if (draft.folders.length >= FOLDERS_MAX) return fail(`At most ${FOLDERS_MAX} folders.`);

      if (findFolder(draft, input.name)) return fail(`A folder named "${input.name}" exists.`);

      const created = createFolder(input.name.trim());
      const folders = [...draft.folders, created];
      const ids: string[] = [];

      for (const ref of input.pages ?? []) {
        const index = pageIndex(draft, ref);

        if (index < 0) return fail(`No page "${ref}".`);

        ids.push(draft.pages[index].id);
      }

      const pages = ids.reduce((current, id) => movePageToFolder(current, folders, id, created.id), draft.pages);
      return {
        draft: {
          ...draft,
          folders,
          pages: arrangePages(pages, folders)
        },
        summary: `${created.name}, ${ids.length} pages`
      };
    }
  }),
  defineTool({
    name: "rename_folder",
    group: "pages",
    description: "Renames a folder.",
    input: z.object({ folder, name }),
    run: (draft, input) => {
      const found = findFolder(draft, input.folder);

      if (!found) return noFolder(input.folder);

      const taken = findFolder(draft, input.name);

      if (taken && taken.id !== found.id) return fail(`A folder named "${input.name}" exists.`);

      return {
        draft: {
          ...draft,
          folders: draft.folders.map((entry) => (entry.id === found.id ? { ...entry, name: input.name.trim() } : entry))
        },
        summary: input.name
      };
    }
  }),
  defineTool({
    name: "delete_folder",
    group: "pages",
    description: "Deletes a folder. Its pages are kept and go back to the top level of the list.",
    input: z.object({ folder }),
    run: (draft, input) => {
      const found = findFolder(draft, input.folder);

      if (!found) return noFolder(input.folder);

      const folders = draft.folders.filter((entry) => entry.id !== found.id);
      return {
        draft: {
          ...draft,
          folders,
          pages: arrangePages(draft.pages, folders)
        },
        summary: found.name
      };
    }
  }),
  defineTool({
    name: "move_page",
    group: "pages",
    description: "Moves a page into a folder, or back to the top level when folder is omitted. Catch-all pages (mode any) always stay last at the top level.",
    input: z.object({
      page,
      folder: folder.optional()
    }),
    run: (draft, input) => {
      const index = pageIndex(draft, input.page);

      if (index < 0) return fail(`No page "${input.page}". Use the page id or name from get_presence.`);

      const target = input.folder === undefined ? undefined : findFolder(draft, input.folder);

      if (input.folder !== undefined && !target) return noFolder(input.folder);

      return {
        draft: {
          ...draft,
          pages: movePageToFolder(draft.pages, draft.folders, draft.pages[index].id, target?.id)
        },
        summary: `${draft.pages[index].name} to ${target?.name ?? "top level"}`
      };
    }
  }),
  defineTool({
    name: "reorder_page",
    group: "pages",
    description:
      "Puts a page before or after another page. It joins the folder of that page. Order matters: the first page that matches the address wins, so keep specific pages above broad ones.",
    input: z.object({
      page,
      target: page,
      place
    }),
    run: (draft, input) => {
      const from = pageIndex(draft, input.page);
      const to = pageIndex(draft, input.target);

      if (from < 0) return fail(`No page "${input.page}".`);

      if (to < 0) return fail(`No page "${input.target}".`);

      const tree = moveInPageTree(
        draft,
        {
          kind: "page",
          id: draft.pages[from].id
        },
        {
          kind: "page",
          id: draft.pages[to].id
        },
        input.place
      );
      return {
        draft: { ...draft, ...tree },
        summary: `${draft.pages[from].name} ${input.place} ${draft.pages[to].name}`
      };
    }
  }),
  defineTool({
    name: "reorder_folder",
    group: "pages",
    description: "Puts a folder before or after another folder in the list, with its pages.",
    input: z.object({
      folder,
      target: folder,
      place
    }),
    run: (draft, input) => {
      const from = findFolder(draft, input.folder);
      const to = findFolder(draft, input.target);

      if (!from) return noFolder(input.folder);

      if (!to) return noFolder(input.target);

      const tree = moveInPageTree(
        draft,
        {
          kind: "folder",
          id: from.id
        },
        {
          kind: "folder",
          id: to.id
        },
        input.place
      );
      return {
        draft: { ...draft, ...tree },
        summary: `${from.name} ${input.place} ${to.name}`
      };
    }
  })
];