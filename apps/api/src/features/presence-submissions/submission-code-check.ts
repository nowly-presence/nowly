import { githubInstallationClient, hasGithubApp } from "@/shared/github-app";
import { serverEnv } from "@nowly/env/server";
import { presenceFolder } from "@nowly/presence-creator";
import { presenceCodeFiles } from "./nolo-repository";
import { SubmissionError } from "./submission-errors";

const unavailable = () => new SubmissionError("REPOSITORY_UNAVAILABLE", "The presences repository cannot be checked right now. Try again later.");

const codeChanged = () => new SubmissionError("CODE_CHANGED", "The code of this presence changed outside the creator. It can now only be edited in the code.");

const sameCodeFiles = (left: Record<string, string>, right: Record<string, string>): boolean =>
  JSON.stringify(Object.entries(left).sort(([a], [b]) => a.localeCompare(b))) === JSON.stringify(Object.entries(right).sort(([a], [b]) => a.localeCompare(b)));

const codeFiles = async (folder: string, refs: string[]): Promise<Array<Record<string, string> | null>> => {
  if (!hasGithubApp()) throw unavailable();

  try {
    const github = await githubInstallationClient();
    return await Promise.all(refs.map((ref) => presenceCodeFiles(github, folder, ref)));
  } catch {
    throw unavailable();
  }
};

export const assertCodeUnchanged = async (published: {
  name: string;
  publishedCommit: string | null;
}): Promise<void> => {
  if (!published.publishedCommit) throw codeChanged();

  const [atPublication, onBase] = await codeFiles(presenceFolder(published.name), [published.publishedCommit, serverEnv.NOLO_BASE_BRANCH]);

  if (!atPublication || !onBase || !sameCodeFiles(atPublication, onBase)) throw codeChanged();
};