import { describe, expect, it } from "vitest";
import { arrangePages, moveInPageTree, movePageToFolder, createFolder, createPage, normalizeDraft, pageSegments } from "./creator-draft";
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

  it("puts loose pages first, then one block per folder", () => {
    expect(arrangePages(draft.pages, draft.folders).map((page) => page.name)).toEqual(["a", "c", "b", "d"]);
    expect(
      pageSegments(draft).map((segment) => [
        segment.folder?.name ?? null,
        segment.pages.map((page) => page.name)
      ])
    ).toEqual([
      [
        null,
        ["a", "c"]
      ],
      [
        "Films",
        ["b", "d"]
      ]
    ]);
  });

  it("matches a loose catch-all page after every folder", () => {
    const rest = createPage("rest");
    const arranged = arrangePages([rest, ...draft.pages], draft.folders);

    expect(arranged.map((page) => page.name)).toEqual(["a", "c", "b", "d", "rest"]);
    expect(
      pageSegments({
        ...draft,
        pages: arranged
      })[0].pages.map((page) => page.name)
    ).toEqual(["a", "c", "rest"]);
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

  it("moves pages and folders around, in and out of each other", () => {
    const empty = createFolder("Empty");
    const start = normalizeDraft({
      ...draft,
      folders: [folder, empty]
    });
    const shape = (tree: Pick<typeof start, "pages" | "folders">) =>
      pageSegments(tree).map((segment) => `${segment.folder?.name ?? "-"}:${segment.pages.map((page) => page.name).join("")}`);
    const page = (index: number) => ({
      kind: "page" as const,
      id: pages[index].id
    });
    const films = {
      kind: "folder" as const,
      id: folder.id
    };
    const blank = {
      kind: "folder" as const,
      id: empty.id
    };

    expect(shape(start)).toEqual(["-:ac", "Films:bd", "Empty:"]);
    expect(shape(moveInPageTree(start, page(2), page(0), "before"))).toEqual(["-:ca", "Films:bd", "Empty:"]);
    expect(shape(moveInPageTree(start, page(3), page(0), "after"))).toEqual(["-:adc", "Films:b", "Empty:"]);
    expect(shape(moveInPageTree(start, page(0), page(3), "before"))).toEqual(["-:c", "Films:bad", "Empty:"]);
    expect(shape(moveInPageTree(start, page(0), blank, "into"))).toEqual(["-:c", "Films:bd", "Empty:a"]);
    expect(shape(moveInPageTree(start, blank, films, "before"))).toEqual(["-:ac", "Empty:", "Films:bd"]);
    expect(moveInPageTree(start, films, page(0), "before")).toEqual({
      pages: start.pages,
      folders: start.folders
    });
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
      ["b", "-"],
      ["d", "F"],
      ["c", "F"]
    ]);
  });
});