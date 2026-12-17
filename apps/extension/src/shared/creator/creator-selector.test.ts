import { afterEach, describe, expect, it, vi } from "vitest";
import { selectorFor } from "@/shared/creator/creator-selector";

const element = (attributes: Record<string, string>, text: string, id = ""): Element => {
  const node = {
    tagName: "H1",
    id,
    textContent: text,
    classList: ["title"],
    parentElement: null,
    getAttribute: (name: string) => attributes[name] ?? null,
    ownerDocument: {
      querySelectorAll: () => [node]
    }
  };
  return node as unknown as Element;
};

describe("selectorFor", () => {
  vi.stubGlobal("CSS", {
    escape: (value: string) => value
  });
  afterEach(() => vi.clearAllMocks());

  it.each([
    [
      "title",
      { title: "Chat qui danse" },
      ""
    ],
    [
      "aria-label",
      { "aria-label": "Play Chat qui danse" },
      ""
    ],
    [
      "data attribute holding the text",
      { "data-testid": "Chat qui danse" },
      ""
    ],
    [
      "id slugged from the text",
      {},
      "chat-qui-danse"
    ]
  ])("never anchors on %s", (_label, attributes: Record<string, string>, id) => {
    expect(selectorFor(element(attributes, "Chat qui danse", id))).toBe("h1.title");
  });

  it("keeps an attribute that does not come from the text", () => {
    expect(selectorFor(element({ "data-testid": "video-name" }, "Chat qui danse"))).toBe('h1[data-testid="video-name"]');
  });
});