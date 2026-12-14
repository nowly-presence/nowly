import { describe, expect, it } from "vitest";
import { createPage, createVariable, renameVariable } from "./creator-draft";

describe("renameVariable", () => {
  it("renames the element and every text that uses it, without colliding", () => {
    const url = createVariable("url", { kind: "url" });
    const other = createVariable("link", { kind: "tabTitle" });
    const page = {
      ...createPage("Home"),
      variables: [url, other],
      details: { "en-US": "On {url} {link}" },
      smallImage: {
        kind: "custom" as const,
        template: "https://x.test/{url}.png"
      }
    };
    const renamed = renameVariable(page, url.id, "link");

    expect(renamed.variables[0].name).toBe("link2");
    expect(renamed.details["en-US"]).toBe("On {link2} {link}");
    expect(renamed.smallImage).toEqual({
      kind: "custom",
      template: "https://x.test/{link2}.png"
    });
  });
});