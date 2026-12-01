import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleCreatorDraft } from "@nowly/presence-creator/creator-fixtures";
import runtime from "@/entrypoints/creator-runtime";

const run = (pathname: string, settings: Record<string, unknown>) => {
  const location = {
    pathname,
    origin: "https://example.com",
    href: `https://example.com${pathname}`
  };
  vi.stubGlobal("location", location);
  vi.stubGlobal("document", {
    title: "Example",
    querySelector: () => null
  });
  vi.stubGlobal("__CREATOR_DATA__", {
    draftId: "draft",
    updatedAt: 1,
    draft: sampleCreatorDraft(),
    logoUrl: "https://assets.example/logo.png",
    locale: "en-US"
  });
  const ctx = {
    settings,
    setActivity: vi.fn(),
    clearActivity: vi.fn()
  };
  runtime.tick(ctx);
  return ctx;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("creator runtime", () => {
  it("sets the activity of the matching page", () => {
    const ctx = run("/results", {});

    expect(ctx.setActivity).toHaveBeenCalledWith(
      expect.objectContaining({
        details: "Searching videos",
        largeImageKey: "https://assets.example/logo.png"
      })
    );
  });

  it("clears the activity when the first line cannot be read", () => {
    const ctx = run("/watch", {});

    expect(ctx.clearActivity).toHaveBeenCalled();
    expect(ctx.setActivity).not.toHaveBeenCalled();
  });

  it("reads the browsing setting stored as text", () => {
    expect(run("/about", { showBrowsing: "true" }).setActivity).toHaveBeenCalledWith(expect.objectContaining({ details: "Example Tube" }));
    expect(run("/about", {}).clearActivity).toHaveBeenCalled();
  });
});