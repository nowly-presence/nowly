import { describe, expect, it } from "vitest";
import { runsLocally } from "@/shared/creator/creator-lifecycle";
import type { InstalledPresences } from "@/shared/types";
import { presenceSlug } from "@nowly/presence-creator/creator-draft";
import { sampleCreatorDraft } from "@nowly/presence-creator/creator-fixtures";
import type { SubmissionStatus } from "@nowly/presence-creator/creator-types";

const ID = "0a1b2c3d";

const draft = (status?: SubmissionStatus) => ({
  ...sampleCreatorDraft(),
  id: ID,
  submission: status ? { id: "s", status, updatedAt: 1 } : undefined
});

const store = {
  [presenceSlug(sampleCreatorDraft().name)]: { source: "store" }
} as unknown as InstalledPresences;

describe("runsLocally", () => {
  it.each([undefined, "submitted", "changes_requested", "approved", "in_progress", "rejected"] as const)("runs while the submission is %s", (status) => {
    expect(runsLocally(draft(status), {}, [])).toBe(true);
  });

  it("stops once published, until the store version has been installed and removed", () => {
    expect(runsLocally(draft("published"), {}, [])).toBe(false);
    expect(runsLocally(draft("published"), {}, [ID])).toBe(true);
  });

  it("never runs next to the installed store version", () => {
    expect(runsLocally(draft(), store, [])).toBe(false);
    expect(runsLocally(draft("published"), store, [ID])).toBe(false);
  });
});