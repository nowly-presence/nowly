import { describe, expect, it } from "vitest";
import { portableActivity } from "@/shared/activity-publication";
import { emptyCustomActivityDraft, validateCustomActivity } from "@/shared/custom-activity";
import { buildActivityFile, parseActivityFile, serializeActivityFile } from "@/shared/custom-activity-share";
import type { CustomActivity } from "@/shared/types";

const APP = "1076862546658738236";

const activity = (discordAppId?: string): CustomActivity => ({
  ...emptyCustomActivityDraft(() => 0),
  id: "focus",
  name: "Focus",
  discordAppId,
  createdAt: 1,
  updatedAt: 1
});

describe("Discord application of a custom activity", () => {
  it("accepts none or an application ID", () => {
    expect(validateCustomActivity(activity()).discordAppId).toBeUndefined();
    expect(validateCustomActivity(activity("")).discordAppId).toBeUndefined();
    expect(validateCustomActivity(activity(APP)).discordAppId).toBeUndefined();
    expect(validateCustomActivity(activity("123")).discordAppId).toBe("invalidAppId");
  });

  it("travels with the activity file", () => {
    const parsed = parseActivityFile(serializeActivityFile(buildActivityFile(activity(APP), {})));

    expect(parsed.ok && parsed.draft.discordAppId).toBe(APP);
    expect(buildActivityFile(activity(), {}).activity).not.toHaveProperty("discordAppId");
  });

  it("refuses a file with an invalid ID", () => {
    expect(parseActivityFile(serializeActivityFile(buildActivityFile(activity("123"), {})))).toEqual({
      ok: false,
      error: "INVALID_ACTIVITY"
    });
  });

  it("stays out of public publications", () => {
    expect(portableActivity(activity(APP), {})).not.toHaveProperty("discordAppId");
  });
});