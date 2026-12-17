import { conditionChecks, conditionValueValid } from "@nowly/presence-creator/creator-conditions";
import type { CreatorCondition, CreatorConditionAction, CreatorConditionCheck } from "@nowly/presence-creator/creator-types";

export const initialOpenCheck = (checks: readonly CreatorConditionCheck[]): number | null => {
  if (checks.length <= 1) return 0;

  const invalid = checks.findIndex((check) => !conditionValueValid(check));
  return invalid === -1 ? null : invalid;
};

export const toggleOpenCheck = (current: number | null, index: number, count: number): number | null => {
  if (count <= 1) return 0;

  return current === index ? null : index;
};

export const openCheckAfterRemove = (current: number | null, removedIndex: number, remainingCount: number): number | null => {
  if (remainingCount <= 1) return 0;
  if (current === null || current === removedIndex) return null;

  return current > removedIndex ? current - 1 : current;
};

export const initialOpenAction = (actions: readonly CreatorConditionAction[]): string | null => (actions.length === 1 ? actions[0].id : null);

export const toggleOpenAction = (current: string | null, id: string, count: number): string | null => {
  if (count <= 1) return id;

  return current === id ? null : id;
};

export const openActionAfterRemove = (current: string | null, remaining: readonly CreatorConditionAction[]): string | null => {
  if (remaining.length === 1) return remaining[0].id;
  if (current && remaining.some((action) => action.id === current)) return current;

  return null;
};

export const shouldCollapseCondition = (condition: CreatorCondition, totalConditions: number): boolean =>
  totalConditions > 1 || (condition.actions.length + condition.elseActions.length > 0 && conditionChecks(condition).every(conditionValueValid));