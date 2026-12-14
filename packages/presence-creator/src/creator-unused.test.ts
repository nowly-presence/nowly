import { describe, expect, it } from "vitest";
import { createPage, createVariable, removeUnusedVariables, unusedVariables } from "./creator-draft";

describe("unused elements", () => {
  it("keeps what a text, an image or a kept derived element needs, and drops the rest", () => {
    const tab = createVariable("tab", { kind: "tabTitle" });
    const user = createVariable("user", {
      kind: "derived",
      from: tab.id,
      steps: []
    });
    const cover = createVariable("cover", {
      kind: "meta",
      property: "og:image"
    });
    const link = createVariable("link", { kind: "url" });
    const orphan = createVariable("orphan", {
      kind: "derived",
      from: link.id,
      steps: []
    });
    const page = {
      ...createPage("Profile"),
      variables: [tab, user, cover, link, orphan],
      details: { "en-US": "Watching {user}" },
      largeImage: {
        kind: "variable" as const,
        variableId: cover.id
      }
    };

    expect(unusedVariables(page).map((variable) => variable.name)).toEqual(["link", "orphan"]);
    expect(removeUnusedVariables([page])[0].variables.map((variable) => variable.name)).toEqual(["tab", "user", "cover"]);
  });
});