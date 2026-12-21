import { describe, expect, it } from "vitest";
import { createDraft } from "./creator-draft";
import { CREATOR_TOOLS, creatorToolSchema, runCreatorTool } from "./creator-tools";
import type { CreatorDraft } from "./creator-types";

const apply = (draft: CreatorDraft, name: string, input: unknown): CreatorDraft => {
  const outcome = runCreatorTool(draft, name, input);

  if ("error" in outcome) throw new Error(`${name}: ${outcome.error}`);

  return outcome.draft;
};

describe("creator tools", () => {
  it("has unique names and a JSON schema for each", () => {
    const names = CREATOR_TOOLS.map((tool) => tool.name);

    expect(new Set(names).size).toBe(names.length);

    for (const tool of CREATOR_TOOLS) expect(creatorToolSchema(tool)).toMatchObject({ type: "object" });
  });

  it("builds a presence end to end", () => {
    let draft = createDraft("en-US");
    draft = apply(draft, "set_name", { name: "Crunchyroll" });
    draft = apply(draft, "set_color", { color: "#F47521" });
    draft = apply(draft, "set_domains", {
      domains: ["https://www.crunchyroll.com/watch"]
    });
    draft = apply(draft, "add_page", {
      name: "Watch",
      path: "/watch/"
    });
    draft = apply(draft, "add_variable_from_element", {
      page: "Watch",
      name: "title",
      selector: "h1.title"
    });
    draft = apply(draft, "set_page_details", {
      page: "Watch",
      value: "{title}"
    });
    draft = apply(draft, "add_condition", {
      page: "Watch",
      variable: "title",
      operator: "notEmpty"
    });

    const condition = draft.pages[0].conditions[0];
    draft = apply(draft, "add_condition_action", {
      page: "Watch",
      condition: condition.id,
      action: {
        kind: "state",
        text: "Now watching"
      }
    });
    draft = apply(draft, "rename_variable", {
      page: "Watch",
      variable: "title",
      name: "episodeTitle"
    });

    expect(draft.domains).toEqual(["crunchyroll.com"]);
    expect(draft.color).toBe("#f47521");
    expect(draft.pages[0].details["en-US"]).toBe("{episodeTitle}");
    expect(draft.pages[0].conditions[0].actions).toHaveLength(1);
  });

  it("rejects unknown variables, tools and bad input", () => {
    const draft = apply(createDraft("en-US"), "add_page", { name: "Home" });

    expect(
      runCreatorTool(draft, "set_page_state", {
        page: "Home",
        value: "{nope}"
      })
    ).toMatchObject({ error: expect.stringContaining("nope") });
    expect(runCreatorTool(draft, "missing_tool", {})).toMatchObject({ error: expect.stringContaining("Unknown tool") });
    expect(runCreatorTool(draft, "set_color", { color: "red" })).toHaveProperty("error");
    expect(runCreatorTool(draft, "delete_page", { page: "Nope" })).toHaveProperty("error");
  });

  it("organises pages in folders", () => {
    let draft = createDraft("en-US");

    for (const name of ["Watch", "Search", "Profile"]) draft = apply(draft, "add_page", { name });

    draft = apply(draft, "add_page", {
      name: "Other",
      mode: "any"
    });
    draft = apply(draft, "add_folder", {
      name: "Browsing",
      pages: ["Search", "Profile"]
    });

    const folderId = draft.folders[0].id;

    expect(draft.pages.map((page) => [page.name, page.folderId])).toEqual([
      ["Watch", undefined],
      ["Search", folderId],
      ["Profile", folderId],
      ["Other", undefined]
    ]);

    draft = apply(draft, "reorder_page", {
      page: "Profile",
      target: "Search",
      place: "before"
    });
    expect(draft.pages.map((page) => page.name)).toEqual(["Watch", "Profile", "Search", "Other"]);

    draft = apply(draft, "move_page", {
      page: "Other",
      folder: "browsing"
    });
    expect(draft.pages.at(-1)).toMatchObject({
      name: "Other",
      folderId
    });

    draft = apply(draft, "rename_folder", {
      folder: "Browsing",
      name: "Explore"
    });
    draft = apply(draft, "delete_folder", { folder: "Explore" });
    expect(draft.folders).toEqual([]);
    expect(draft.pages.every((page) => !page.folderId)).toBe(true);
    expect(draft.pages.at(-1)?.name).toBe("Other");

    expect(
      runCreatorTool(draft, "move_page", {
        page: "Watch",
        folder: "Nope"
      })
    ).toHaveProperty("error");
    expect(
      runCreatorTool(draft, "add_folder", {
        name: "X",
        pages: ["Nope"]
      })
    ).toHaveProperty("error");
  });

  it("duplicates a page with fresh ids", () => {
    let draft = apply(createDraft("en-US"), "add_page", { name: "Watch" });
    draft = apply(draft, "add_variable_from_meta", {
      page: "Watch",
      name: "poster",
      property: "og:image"
    });
    draft = apply(draft, "duplicate_page", { page: "Watch" });

    const [first, copy] = draft.pages;

    expect(draft.pages).toHaveLength(2);
    expect(copy.id).not.toBe(first.id);
    expect(copy.variables[0].id).not.toBe(first.variables[0].id);
  });
});