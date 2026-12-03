import { getDb } from "@/db/client";
import { githubInstallationClient, hasGithubApp } from "@/shared/github-app";
import { presenceSubmission } from "@nowly/database/schema/creator";
import { eq } from "drizzle-orm";
import { pullRequestState } from "./nolo-repository";
import { markPullRequestClosed, markSubmissionPublished } from "./submission-review.service";
import { SubmissionError } from "./submission-errors";
import { openSubmissionPullRequest } from "./submission-pull-request";

export type PublicationCheck = "published" | "closed" | "open" | "no-pull-request";

export const verifyPublication = async (submissionId: string, adminId: string): Promise<PublicationCheck> => {
  const [row] = await getDb()
    .select({
      slug: presenceSubmission.slug,
      status: presenceSubmission.status,
      prNumber: presenceSubmission.prNumber
    })
    .from(presenceSubmission)
    .where(eq(presenceSubmission.id, submissionId));

  if (!row) throw new SubmissionError("SUBMISSION_NOT_FOUND", "This submission does not exist.");

  if (row.status !== "in_progress") throw new SubmissionError("INVALID_TRANSITION", `The submission is ${row.status}, not being published.`);

  if (!row.prNumber) {
    await openSubmissionPullRequest(submissionId);
    return "no-pull-request";
  }

  if (!hasGithubApp()) throw new SubmissionError("REPOSITORY_UNAVAILABLE", "The presences repository cannot be checked right now.");

  const state = await githubInstallationClient()
    .then((github) => pullRequestState(github, row.prNumber ?? 0))
    .catch(() => {
      throw new SubmissionError("REPOSITORY_UNAVAILABLE", "The pull request cannot be read right now. Try again later.");
    });

  if (typeof state === "object") {
    await markSubmissionPublished({
      slug: row.slug,
      commit: state.merged,
      pr: row.prNumber,
      actor: {
        kind: "user",
        userId: adminId
      }
    });
    return "published";
  }

  if (state === "closed") {
    await markPullRequestClosed({
      slug: row.slug,
      pr: row.prNumber
    });
    return "closed";
  }

  return "open";
};