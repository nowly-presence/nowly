import { describe, expect, it } from "vitest";
import type { CreatorSubmission, SubmissionStatus } from "@nowly/presence-creator/creator-types";
import { planSubmissionNotices, submissionKey } from "@/shared/creator/submission-notification";

const submission = (status: SubmissionStatus, extra: Partial<CreatorSubmission> = {}): CreatorSubmission => ({
  id: "s1",
  status,
  revision: 1,
  updatedAt: 1,
  ...extra
});

const plan = (next: CreatorSubmission, localStatus: SubmissionStatus, notified: Record<string, string> = {}) =>
  planSubmissionNotices([next], { s1: submission(localStatus) }, notified);

describe("planSubmissionNotices", () => {
  it.each([
    ["submitted", "changes_requested"],
    ["submitted", "approved"],
    ["submitted", "rejected"],
    ["approved", "rejected"],
    ["approved", "in_progress"],
    ["in_progress", "published"],
    ["approved", "published"],
    ["in_progress", "changes_requested"]
  ] as const)("notifies %s to %s", (from, to) => {
    expect(plan(submission(to), from).notices).toEqual([
      {
        id: "s1",
        kind: to
      }
    ]);
  });

  it("does not notify without a change", () => {
    expect(plan(submission("approved"), "approved").notices).toEqual([]);
  });

  it("does not notify when the author resubmits", () => {
    expect(plan(submission("submitted", { revision: 2 }), "changes_requested").notices).toEqual([]);
  });

  it("uses one notice for the final status when steps are skipped", () => {
    const stored = { s1: submissionKey(submission("submitted")) };
    expect(plan(submission("published"), "submitted", stored).notices).toEqual([
      {
        id: "s1",
        kind: "published"
      }
    ]);
  });

  it("compares against the stored key and not the local draft", () => {
    const stored = { s1: submissionKey(submission("approved")) };
    expect(plan(submission("approved"), "submitted", stored).notices).toEqual([]);
    expect(plan(submission("approved"), "approved", { s1: submissionKey(submission("submitted")) }).notices).toEqual([
      {
        id: "s1",
        kind: "approved"
      }
    ]);
  });

  it("notifies a new comment once", () => {
    const commented = submission("submitted", {
      lastReviewId: "r1",
      lastReviewVerdict: "comment"
    });
    const first = plan(commented, "submitted", { s1: submissionKey(submission("submitted")) });
    expect(first.notices).toEqual([
      {
        id: "s1",
        kind: "comment"
      }
    ]);
    expect(plan(commented, "submitted", first.notified).notices).toEqual([]);
  });

  it("ignores the review that already existed before the first poll", () => {
    const commented = submission("submitted", {
      lastReviewId: "r1",
      lastReviewVerdict: "comment"
    });
    expect(plan(commented, "submitted").notices).toEqual([]);
  });

  it("sends one notice when the status and the review change together", () => {
    const asked = submission("changes_requested", {
      lastReviewId: "r2",
      lastReviewVerdict: "request_changes"
    });
    expect(plan(asked, "submitted", { s1: submissionKey(submission("submitted")) }).notices).toEqual([
      {
        id: "s1",
        kind: "changes_requested"
      }
    ]);
  });

  it("ignores a response without a review", () => {
    expect(plan(submission("submitted"), "submitted", { s1: submissionKey(submission("submitted")) }).notices).toEqual([]);
  });

  it("drops the entries of removed drafts and keeps the ones it could not refresh", () => {
    const result = planSubmissionNotices(
      [],
      { s1: submission("approved") },
      {
        s1: "approved:1:",
        gone: "approved:1:"
      }
    );
    expect(result.notified).toEqual({ s1: "approved:1:" });
  });

  it("skips submissions that have no local draft", () => {
    expect(planSubmissionNotices([submission("approved")], {}, {})).toEqual({
      notices: [],
      notified: {}
    });
  });
});