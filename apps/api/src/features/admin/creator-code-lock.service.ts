import { getDb } from "@/db/client";
import { baseCommitSha } from "@/features/presence-submissions/nolo-repository";
import { assertCodeUnchanged } from "@/features/presence-submissions/submission-code-check";
import { getCreatorPresence } from "@/features/presence-submissions/submission-detail.service";
import { SubmissionError } from "@/features/presence-submissions/submission-errors";
import { githubInstallationClient, hasGithubApp } from "@/shared/github-app";
import { creatorPresence } from "@nowly/database/schema/creator";
import { asc, eq } from "drizzle-orm";
import { recordAdminAction, type AuditActor } from "./audit.service";

export type CreatorCodeLock = {
  slug: string;
  locked: boolean | null;
};

const isLocked = async (slug: string): Promise<boolean | null> => {
  const found = await getCreatorPresence(slug);

  if (!found) return null;

  try {
    await assertCodeUnchanged(found.code);
    return false;
  } catch (error) {
    return error instanceof SubmissionError && error.code === "CODE_CHANGED" ? true : null;
  }
};

export const listCreatorCodeLocks = async (): Promise<CreatorCodeLock[]> => {
  const rows = await getDb().select({ slug: creatorPresence.slug }).from(creatorPresence).orderBy(asc(creatorPresence.slug));

  return Promise.all(
    rows.map(async ({ slug }) => ({
      slug,
      locked: await isLocked(slug)
    }))
  );
};

export const setCreatorCodeLocked = async (actor: AuditActor, slug: string, locked: boolean): Promise<"updated" | "not-found" | "unavailable"> => {
  const [row] = await getDb().select({ slug: creatorPresence.slug }).from(creatorPresence).where(eq(creatorPresence.slug, slug)).limit(1);

  if (!row) return "not-found";

  let commit: string | null = null;

  if (!locked) {
    if (!hasGithubApp()) return "unavailable";

    try {
      commit = await baseCommitSha(await githubInstallationClient());
    } catch {
      return "unavailable";
    }
  }

  await getDb().transaction(async (tx) => {
    await tx.update(creatorPresence).set({ publishedCommit: commit }).where(eq(creatorPresence.slug, slug));
    await recordAdminAction(tx, actor, {
      action: locked ? "presence.code-lock" : "presence.code-unlock",
      targetType: "presence",
      targetId: slug
    });
  });
  return "updated";
};