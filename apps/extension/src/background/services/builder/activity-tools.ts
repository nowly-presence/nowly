import type { AiToolResult } from "@/background/services/builder/tools";
import { deleteCustomActivity, saveCustomActivity, setActiveCustomActivity } from "@/background/managers/custom-activity-manager";
import { getCustomActivities } from "@/background/storage/custom-activities.store";
import { AI_ACTIVITY_TOOLS } from "@/shared/builder/catalog";
import { emptyCustomActivityDraft, validateCustomActivity } from "@/shared/custom-activity";
import type { CustomActivity, CustomActivityDraft } from "@/shared/types";

type ActivityToolName = keyof typeof AI_ACTIVITY_TOOLS;

export const isActivityTool = (name: string): name is ActivityToolName => name in AI_ACTIVITY_TOOLS;

const failure = (error: string): AiToolResult => ({
  ok: false,
  error
});

const draftOf = ({ createdAt: _createdAt, updatedAt: _updatedAt, provenance: _provenance, ...draft }: CustomActivity): CustomActivityDraft => draft;

const SAVE_ERRORS = {
  INVALID: "Some fields are invalid. Call validate_activity or fix the values.",
  LIMIT_REACHED: "The user reached the maximum number of custom activities.",
  NOT_FOUND: "No such activity. Use list_activities.",
  LOCAL_CHANGED: "The activity changed meanwhile. Call get_activity and retry."
} as const;

const save = async (draft: CustomActivityDraft, expectedUpdatedAt?: number): Promise<AiToolResult> => {
  const result = await saveCustomActivity(draft, expectedUpdatedAt);

  return result.ok ? { ok: true, summary: result.activity.name, data: { id: result.activity.id } } : failure(SAVE_ERRORS[result.error]);
};

const find = async (id: string): Promise<CustomActivity | undefined> => (await getCustomActivities()).items.find((item) => item.id === id);

export const runActivityTool = async (name: ActivityToolName, raw: unknown): Promise<AiToolResult> => {
  const parsed = AI_ACTIVITY_TOOLS[name].input.safeParse(raw);

  if (!parsed.success) return failure(parsed.error.issues.map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`).join("; "));

  const input: Record<string, unknown> = parsed.data;

  if (name === "list_activities") {
    const { items } = await getCustomActivities();

    return {
      ok: true,
      summary: `${items.length} activities`,
      data: items.map((item) => ({
        id: item.id,
        name: item.name,
        details: item.details,
        state: item.state
      }))
    };
  }

  if (name === "create_activity") return save({ ...emptyCustomActivityDraft(), ...parsed.data } as CustomActivityDraft);

  const existing = await find(String(input.activityId));

  if (!existing) return failure("No such activity. Use list_activities.");

  if (name === "get_activity") return {
    ok: true,
    summary: existing.name,
    data: draftOf(existing)
  };

  if (name === "set_activity_active") {
    const on = input.active === true;

    if (on) await setActiveCustomActivity(existing.id);
    else if ((await getCustomActivities()).activeId === existing.id) await setActiveCustomActivity(null);

    return {
      ok: true,
      summary: on ? "on" : "off"
    };
  }

  if (name === "delete_activity") {
    const removed = await deleteCustomActivity(existing.id);

    return removed.ok ? { ok: true, summary: existing.name } : failure(`Could not delete: ${removed.error ?? "unknown error"}.`);
  }

  if (name === "validate_activity") {
    const errors = validateCustomActivity(draftOf(existing));

    return {
      ok: true,
      summary: `${Object.keys(errors).length} issues`,
      data: errors
    };
  }

  const { activityId: _id, ...patch } = input;

  return save({ ...draftOf(existing), ...patch }, existing.updatedAt);
};