import { describe, expect, it } from "vitest";
import { AI_ACTIVITY_TOOLS, AI_CATALOG } from "@/shared/builder/catalog";

describe("activity tools catalog", () => {
  it("exposes every activity tool in the catalog under the activities group", () => {
    const names = AI_CATALOG.filter((tool) => tool.group === "activities").map((tool) => tool.name);
    expect(names.sort()).toEqual(Object.keys(AI_ACTIVITY_TOOLS).sort());
  });

  it("requires a name to create an activity and accepts a partial update", () => {
    expect(AI_ACTIVITY_TOOLS.create_activity.input.safeParse({}).success).toBe(false);
    expect(AI_ACTIVITY_TOOLS.create_activity.input.safeParse({ name: "Reading" }).success).toBe(true);
    expect(
      AI_ACTIVITY_TOOLS.update_activity.input.safeParse({
        activityId: "a",
        details: "Chapter 3"
      }).success
    ).toBe(true);
  });

  it("rejects unknown icons, colours and too many buttons", () => {
    const base = { name: "Reading" };
    expect(
      AI_ACTIVITY_TOOLS.create_activity.input.safeParse({
        ...base,
        largeImage: {
          kind: "icon",
          icon: "nope",
          color: "#0891b2"
        }
      }).success
    ).toBe(false);
    expect(
      AI_ACTIVITY_TOOLS.create_activity.input.safeParse({
        ...base,
        largeImage: {
          kind: "icon",
          icon: "book",
          color: "#123456"
        }
      }).success
    ).toBe(false);
    expect(
      AI_ACTIVITY_TOOLS.create_activity.input.safeParse({
        ...base,
        largeImage: {
          kind: "icon",
          icon: "book",
          color: "#0891b2"
        }
      }).success
    ).toBe(true);
    const button = {
      label: "Site",
      url: "https://example.com"
    };
    expect(
      AI_ACTIVITY_TOOLS.create_activity.input.safeParse({
        ...base,
        buttons: [button, button, button]
      }).success
    ).toBe(false);
  });
});