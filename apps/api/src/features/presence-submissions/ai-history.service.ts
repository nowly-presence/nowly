import { getDb } from "@/db/client";
import { user } from "@nowly/database/schema/auth";
import { presenceSubmission, presenceSubmissionRevision } from "@nowly/database/schema/creator";
import { asc, eq, inArray } from "drizzle-orm";
import { AiCallSchema } from "./submission.schemas";
import { z } from "zod";

const AiCallsSchema = z.array(AiCallSchema);

export const getAiHistory = async (submissionId: string) => {
  const db = getDb();
  const [submission] = await db.select({ slug: presenceSubmission.slug }).from(presenceSubmission).where(eq(presenceSubmission.id, submissionId)).limit(1);

  if (!submission) return null;

  const rows = await db
    .select({
      submissionId: presenceSubmissionRevision.submissionId,
      revision: presenceSubmissionRevision.number,
      authorId: presenceSubmissionRevision.authorId,
      aiCalls: presenceSubmissionRevision.aiCalls,
      createdAt: presenceSubmissionRevision.createdAt
    })
    .from(presenceSubmissionRevision)
    .innerJoin(presenceSubmission, eq(presenceSubmission.id, presenceSubmissionRevision.submissionId))
    .where(eq(presenceSubmission.slug, submission.slug))
    .orderBy(asc(presenceSubmissionRevision.createdAt));

  const authorIds = [...new Set(rows.flatMap((row) => (row.authorId ? [row.authorId] : [])))];
  const authors = authorIds.length
    ? await db
        .select({
          id: user.id,
          name: user.name
        })
        .from(user)
        .where(inArray(user.id, authorIds))
    : [];
  const names = new Map(authors.map((author) => [author.id, author.name]));

  const blocks = rows.flatMap((row) => {
    const parsed = AiCallsSchema.safeParse(row.aiCalls);
    const calls = parsed.success ? [...parsed.data].sort((a, b) => a.at - b.at) : [];

    if (!calls.length) return [];

    return [
      {
        submissionId: row.submissionId,
        revision: row.revision,
        author: row.authorId ? { id: row.authorId, name: names.get(row.authorId) ?? null } : null,
        from: new Date(calls[0].at).toISOString(),
        to: new Date(calls[calls.length - 1].at).toISOString(),
        sentAt: row.createdAt.toISOString(),
        calls
      }
    ];
  });

  return {
    slug: submission.slug,
    blocks: blocks.sort((a, b) => a.from.localeCompare(b.from))
  };
};