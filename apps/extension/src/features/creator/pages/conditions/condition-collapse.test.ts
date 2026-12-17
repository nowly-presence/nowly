import { describe, expect, it } from "vitest";
import type { CreatorCondition, CreatorConditionAction, CreatorConditionCheck } from "@nowly/presence-creator/creator-types";
import { initialOpenAction, initialOpenCheck, openActionAfterRemove, openCheckAfterRemove, shouldCollapseCondition, toggleOpenAction, toggleOpenCheck } from "@/features/creator/pages/conditions/condition-collapse";

const check = (value = "live"): CreatorConditionCheck => ({
  variableId: "v1",
  type: "text",
  operator: "contains",
  value,
  valueMax: ""
});

const action = (id: string): CreatorConditionAction => ({
  id,
  kind: "hidePresence"
});

const condition = (id: string, extraCount = 0, actionCount = 1): CreatorCondition => ({
  id,
  ...check(),
  join: "and",
  extraChecks: Array.from({ length: extraCount }, () => check()),
  actions: Array.from({ length: actionCount }, (_, index) => action(`${id}-a-${index}`)),
  elseActions: []
});

describe("condition collapse state", () => {
  it("keeps a single check open and collapses multiple valid checks on open", () => {
    expect(initialOpenCheck([check()])).toBe(0);
    expect(
      initialOpenCheck([
        check(),
        check()
      ])
    ).toBeNull();
    expect(
      initialOpenCheck([
        check("ok"),
        check("")
      ])
    ).toBe(1);
  });

  it("switches open check like an accordion when multiple checks exist", () => {
    expect(toggleOpenCheck(0, 0, 1)).toBe(0);
    expect(toggleOpenCheck(null, 1, 3)).toBe(1);
    expect(toggleOpenCheck(1, 2, 3)).toBe(2);
    expect(toggleOpenCheck(2, 2, 3)).toBeNull();
  });

  it("shifts or re-opens remaining check after removal", () => {
    expect(openCheckAfterRemove(2, 1, 2)).toBe(1);
    expect(openCheckAfterRemove(1, 1, 2)).toBeNull();
    expect(openCheckAfterRemove(null, 1, 1)).toBe(0);
  });

  it("handles branch actions open state automatically", () => {
    expect(initialOpenAction([action("a1")])).toBe("a1");
    expect(
      initialOpenAction([
        action("a1"),
        action("a2")
      ])
    ).toBeNull();
    expect(toggleOpenAction("a1", "a2", 2)).toBe("a2");
    expect(toggleOpenAction("a2", "a2", 2)).toBeNull();
    expect(openActionAfterRemove("a2", [action("a1")])).toBe("a1");
    expect(
      openActionAfterRemove("a2", [
        action("a1"),
        action("a3")
      ])
    ).toBeNull();
  });

  it("auto-collapses a filled page condition, even alone, and keeps an unfinished one open", () => {
    const simple = condition("c1", 0, 1);
    const withAnd = condition("c1", 1, 1);

    expect(shouldCollapseCondition(simple, 1)).toBe(true);
    expect(shouldCollapseCondition(condition("c1", 0, 0), 1)).toBe(false);
    expect(shouldCollapseCondition({ ...simple, ...check("") }, 1)).toBe(false);
    expect(shouldCollapseCondition(withAnd, 1)).toBe(true);
    expect(shouldCollapseCondition(simple, 2)).toBe(true);
  });
});