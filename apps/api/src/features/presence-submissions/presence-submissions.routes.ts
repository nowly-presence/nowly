import type { AppEnv } from "@/context";
import { accountOf, requireExtensionToken, requireSession, resolveAccount } from "@/features/account/extension-token.middleware";
import { requireCapability } from "@/features/admin/admin.middleware";
import { getUserRole } from "@/features/admin/roles.service";
import { requireSecret } from "@/features/auth/auth.middleware";
import { limitBody } from "@/middleware/body-limit";
import { HOUR_MS, MINUTE_MS, rateLimit } from "@/middleware/rate-limit";
import { jsonBody } from "@/shared/request-body";
import { serverEnv } from "@nowly/env/server";
import { parseCreatorDefinition } from "@nowly/presence-creator";
import { hasCapability } from "@nowly/shared/roles";
import { Hono, type Context } from "hono";
import { assertCodeUnchanged } from "./submission-code-check";
import { SubmissionError } from "./submission-errors";
import { getAiHistory } from "./ai-history.service";
import { getCreatorPresence, getSubmissionAuthorId, getSubmissionDetail, countReviewQueue, listOwnCreations, listOwnPublishedCreations, listReviewQueue } from "./submission-detail.service";
import { openPendingPullRequests, openSubmissionPullRequest } from "./submission-pull-request";
import { verifyPublication } from "./submission-verify";
import { markPullRequestClosed, markSubmissionPublished, publishSubmission, publishSubmissionAnnouncement, renderSubmissionAnnouncementImage, reviewSubmission } from "./submission-review.service";
import { ANNOUNCEMENT_IMAGES_PER_MINUTE, PUBLISHED_DRAFTS_PER_HOUR, ProposalBodySchema, PublishBodySchema, PublishedWebhookSchema, QueueFilterSchema, PullRequestClosedWebhookSchema, ReviewBodySchema, SubmitBodySchema, SUBMISSION_BODY_LIMIT, SUBMISSIONS_PER_HOUR, SubmissionIdsSchema } from "./submission.schemas";
import { dismissSubmission, listOwnSubmissions, submitPresence } from "./submission.service";

const SUBMIT_RATE_LIMIT = rateLimit({
  name: "presence-submissions",
  max: SUBMISSIONS_PER_HOUR,
  windowMs: HOUR_MS,
  key: (c: Context<AppEnv>) => accountOf(c).userId
});
const PUBLISHED_DRAFT_RATE_LIMIT = rateLimit({
  name: "creator-presence-drafts",
  max: PUBLISHED_DRAFTS_PER_HOUR,
  windowMs: HOUR_MS
});
const ANNOUNCEMENT_IMAGE_RATE_LIMIT = rateLimit({
  name: "announcement-image",
  max: ANNOUNCEMENT_IMAGES_PER_MINUTE,
  windowMs: MINUTE_MS
});

const requireWebhookSecret = requireSecret(() => serverEnv.CREATOR_WEBHOOK_SECRET, "CREATOR_WEBHOOK_SECRET_MISSING");

const failure = (c: Context, error: unknown) => {
  if (error instanceof SubmissionError) return c.json(
    {
      error: error.code,
      message: error.detail,
      ...error.extra
    },
    error.status
  );

  throw error;
};

const canRead = async (c: Context, submissionId: string): Promise<"ok" | 401 | 404> => {
  const account = await resolveAccount(c);

  if (!account) return 401;

  const authorId = await getSubmissionAuthorId(submissionId);

  if (!authorId) return 404;
  if (authorId === account.userId) return "ok";

  return hasCapability(await getUserRole(account.userId), "review") ? "ok" : 404;
};

export const presenceSubmissionRoutes = new Hono<AppEnv>()
  .post("/me/presence-submissions", requireExtensionToken("creator"), SUBMIT_RATE_LIMIT, limitBody(SUBMISSION_BODY_LIMIT), async (c) => {
    const body = SubmitBodySchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json(
      {
        error: "INVALID_DEFINITION",
        message: "The submission is malformed."
      },
      422
    );

    try {
      const summary = await submitPresence({
        userId: accountOf(c).userId,
        definition: body.data.definition,
        translate: body.data.translate,
        baseRevision: body.data.baseRevision,
        test: body.data.test,
        aiCalls: body.data.aiCalls,
        assets: body.data.assets
      });
      if (summary.prUrl) void openSubmissionPullRequest(summary.id).catch(() => undefined);
      return c.json(summary, 201);
    } catch (error) {
      return failure(c, error);
    }
  })
  .get("/me/presence-submissions", requireExtensionToken("creator"), async (c) => {
    const ids = SubmissionIdsSchema.safeParse(c.req.query("ids") ?? "");

    if (!ids.success) return c.json({ error: "INVALID_QUERY" }, 400);

    return c.json(await listOwnSubmissions(accountOf(c).userId, ids.data));
  })
  .delete("/me/presence-submissions/:id", requireExtensionToken("creator"), async (c) => {
    try {
      await dismissSubmission(accountOf(c).userId, c.req.param("id"));
      return c.body(null, 204);
    } catch (error) {
      return failure(c, error);
    }
  })
  .get("/me/creations", requireSession, async (c) => {
    c.header("Cache-Control", "no-store");
    return c.json({ items: await listOwnCreations(accountOf(c).userId) });
  })
  .get("/me/published-presences", requireExtensionToken("creator"), async (c) => {
    c.header("Cache-Control", "no-store");
    return c.json({ items: await listOwnPublishedCreations(accountOf(c).userId) });
  })
  .get("/presence-submissions/queue", requireCapability("review"), async (c) => {
    const filter = QueueFilterSchema.safeParse(c.req.query());

    if (!filter.success) return c.json({ error: "INVALID_QUERY" }, 400);

    c.header("Cache-Control", "no-store");
    const [items, counts] = await Promise.all([
      listReviewQueue(filter.data.status),
      countReviewQueue()
    ]);
    return c.json({ items, counts });
  })
  .get("/creator-presences/:slug", async (c) => {
    const found = await getCreatorPresence(c.req.param("slug"));

    if (!found) return c.json({ error: "NOT_CREATOR_PRESENCE" }, 404);

    c.header("Cache-Control", "no-store");
    return c.json(found.presence);
  })
  .get("/creator-presences/:slug/draft", PUBLISHED_DRAFT_RATE_LIMIT, async (c) => {
    const found = await getCreatorPresence(c.req.param("slug"));

    if (!found) return c.json({ error: "NOT_CREATOR_PRESENCE" }, 404);

    try {
      await assertCodeUnchanged(found.code);
    } catch (error) {
      return failure(c, error);
    }

    c.header("Cache-Control", "no-store");
    return c.json(found.presence);
  })
  .post("/presence-submissions/published", requireWebhookSecret, async (c) => {
    const body = PublishedWebhookSchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

    try {
      return c.json(
        await markSubmissionPublished({
          ...body.data,
          actor: { kind: "secret" }
        })
      );
    } catch (error) {
      return failure(c, error);
    }
  })
  .post("/presence-submissions/pull-request-closed", requireWebhookSecret, async (c) => {
    const body = PullRequestClosedWebhookSchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

    try {
      return c.json(await markPullRequestClosed(body.data));
    } catch (error) {
      return failure(c, error);
    }
  })
  .post("/presence-submissions/pull-requests", requireWebhookSecret, async (c) => c.json(await openPendingPullRequests()))
  .get("/presence-submissions/:id", async (c) => {
    const id = c.req.param("id");
    const access = await canRead(c, id);

    if (access === 401) return c.json({ error: "UNAUTHORIZED" }, 401);
    if (access === 404) return c.json({ error: "SUBMISSION_NOT_FOUND" }, 404);

    c.header("Cache-Control", "no-store");
    return c.json(await getSubmissionDetail(id));
  })
  .get("/presence-submissions/:id/ai-history", requireCapability("review"), async (c) => {
    const history = await getAiHistory(c.req.param("id"));

    if (!history) return c.json({ error: "SUBMISSION_NOT_FOUND" }, 404);

    c.header("Cache-Control", "no-store");
    return c.json(history);
  })
  .post("/presence-submissions/:id/reviews", requireCapability("review"), async (c) => {
    const body = ReviewBodySchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_REVIEW" }, 400);

    try {
      return c.json(
        await reviewSubmission({
          ...body.data,
          reviewerId: accountOf(c).userId,
          submissionId: c.req.param("id"),
          allowSelfReview: c.get("staff").capabilities.includes("manage")
        })
      );
    } catch (error) {
      return failure(c, error);
    }
  })
  .post("/presence-submissions/:id/proposals", requireExtensionToken("creator"), limitBody(SUBMISSION_BODY_LIMIT), async (c) => {
    const reviewerId = accountOf(c).userId;
    const role = await getUserRole(reviewerId);

    if (!hasCapability(role, "review")) return c.json({ error: "FORBIDDEN" }, 403);

    const body = ProposalBodySchema.safeParse(await jsonBody(c));
    const definition = body.success ? parseCreatorDefinition(body.data.definition) : null;

    if (!body.success || !definition) return c.json({ error: "INVALID_REVIEW" }, 400);

    try {
      return c.json(
        await reviewSubmission({
          reviewerId,
          submissionId: c.req.param("id"),
          revision: body.data.revision,
          verdict: "request_changes",
          message: body.data.message,
          comments: [],
          definition,
          allowSelfReview: hasCapability(role, "manage")
        })
      );
    } catch (error) {
      return failure(c, error);
    }
  })
  .post("/presence-submissions/:id/publish", requireCapability("publish"), async (c) => {
    const body = PublishBodySchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_REQUEST_BODY" }, 400);

    try {
      const published = await publishSubmission({
        adminId: accountOf(c).userId,
        submissionId: c.req.param("id"),
        revision: body.data.revision
      });
      void openSubmissionPullRequest(published.id).catch(() => undefined);
      return c.json(published);
    } catch (error) {
      return failure(c, error);
    }
  })
  .post("/presence-submissions/:id/announcement/publish-now", requireCapability("publish"), async (c) => {
    try {
      return c.json(
        await publishSubmissionAnnouncement({
          adminId: accountOf(c).userId,
          submissionId: c.req.param("id")
        })
      );
    } catch (error) {
      return failure(c, error);
    }
  })
  .get("/presence-submissions/:id/announcement/image", requireCapability("publish"), ANNOUNCEMENT_IMAGE_RATE_LIMIT, async (c) => {
    try {
      const image = await renderSubmissionAnnouncementImage(c.req.param("id"));

      if (!image) return c.json({ error: "ANNOUNCEMENT_IMAGE_UNAVAILABLE" }, 404);

      c.header("Cache-Control", "no-store");
      return c.body(new Uint8Array(image), 200, { "Content-Type": "image/png" });
    } catch (error) {
      return failure(c, error);
    }
  })
  .post("/presence-submissions/:id/verify", requireCapability("publish"), async (c) => {
    try {
      return c.json({ outcome: await verifyPublication(c.req.param("id"), accountOf(c).userId) });
    } catch (error) {
      return failure(c, error);
    }
  })
  .post("/presence-submissions/:id/pull-request", requireCapability("publish"), async (c) =>
    c.json({ outcome: await openSubmissionPullRequest(c.req.param("id")) })
  );