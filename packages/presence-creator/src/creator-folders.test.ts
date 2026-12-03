import { describe, expect, it } from "vitest";
import { arrangePages, movePageToFolder, createFolder, createPage, normalizeDraft, pageSegments } from "./creator-draft";
import { sampleCreatorDraft } from "./creator-fixtures";
import { generatePresenceSource } from "./creator-codegen";
import { parseCreatorDefinition } from "./creator-schema";

describe("page folders", () => {
  const folder = createFolder("Films");
  const pages = ["a", "b", "c", "d"].map((name) => createPage(name, `/${name}`));

  const draft = {
    ...sampleCreatorDraft(),
    folders: [folder],
    pages: [
      pages[0],
      {
        ...pages[1],
        folderId: folder.id
      },
      pages[2],
      {
        ...pages[3],
        folderId: folder.id
      }
    ]
  };

  it("keeps a folder in one block at its first page", () => {
    expect(arrangePages(draft.pages, draft.folders).map((page) => page.name)).toEqual(["a", "b", "d", "c"]);
    expect(
      pageSegments(draft).map((segment) => [
        segment.folder?.name ?? null,
        segment.pages.map((page) => page.name)
      ])
    ).toEqual([
      [
        null,
        ["a"]
      ],
      [
        "Films",
        ["b", "d"]
      ],
      [
        null,
        ["c"]
      ]
    ]);
  });

  it("drops unknown folders and lists empty ones", () => {
    const empty = createFolder("Empty");
    const normalized = normalizeDraft({
      ...draft,
      folders: [folder, empty],
      pages: [
        {
          ...pages[0],
          folderId: "gone"
        }
      ]
    });

    expect(normalized.pages[0].folderId).toBeUndefined();
    expect(pageSegments(normalized).at(-1)?.folder?.name).toBe("Empty");
  });

  it("does not change the generated code and survives the schema", () => {
    const flat = {
      ...draft,
      folders: [],
      pages: draft.pages.map((page) => ({
        ...page,
        folderId: undefined
      }))
    };
    const arranged = normalizeDraft(draft);

    expect(
      generatePresenceSource({
        ...flat,
        pages: arranged.pages.map((page) => ({
          ...page,
          folderId: undefined
        }))
      })
    ).toBe(generatePresenceSource(arranged));
    expect(parseCreatorDefinition(arranged)?.folders).toHaveLength(1);
  });

  it("drops a page at the end of a folder or right after the one it leaves", () => {
    const into = movePageToFolder(draft.pages, draft.folders, pages[2].id, folder.id);

    expect(into.map((page) => [page.name, page.folderId ? "F" : "-"])).toEqual([
      ["a", "-"],
      ["b", "F"],
      ["d", "F"],
      ["c", "F"]
    ]);

    const out = movePageToFolder(into, draft.folders, pages[1].id, undefined);

    expect(out.map((page) => [page.name, page.folderId ? "F" : "-"])).toEqual([
      ["a", "-"],
      ["d", "F"],
      ["c", "F"],
      ["b", "-"]
    ]);
  });
});