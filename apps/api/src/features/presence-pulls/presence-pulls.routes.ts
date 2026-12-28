import type { AppEnv } from "@/context";
import { accountOf } from "@/features/account/extension-token.middleware";
import { requireCapability } from "@/features/admin/admin.middleware";
import { MINUTE_MS, rateLimit } from "@/middleware/rate-limit";
import { jsonBody } from "@/shared/request-body";
import { REVIEW_MESSAGE_MAX_LENGTH } from "@nowly/presence-creator/creator-submission-policy";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { getPullDetail, listOpenPulls, PullRequestError, reviewPreview, submitPullReview, type PullVerdict } from "./pull-request.service";

const PREVIEW_RATE_LIMIT = rateLimit({
  name: "presence-pull-preview",
  max: 30,
  windowMs: MINUTE_MS,
  key: (c: Context<AppEnv>) => accountOf(c).userId
});

const VerdictSchema = z.enum(["comment", "request_changes", "approve", "reject"]);
const PreviewBodySchema = z.strictObject({
  verdict: VerdictSchema,
  message: z.string().trim().max(REVIEW_MESSAGE_MAX_LENGTH).default("")
});
const ReviewBodySchema = z.strictObject({
  verdict: VerdictSchema,
  comment: z.string().trim().max(REVIEW_MESSAGE_MAX_LENGTH).default(""),
  headSha: z.string().regex(/^[a-f0-9]{7,40}$/i)
});

const failure = (c: Context, error: unknown) => {
  if (error instanceof PullRequestError) return c.json(
    {
      error: error.code,
      message: error.detail
    },
    error.status
  );

  throw error;
};

const pullNumber = (c: Context): number | null => {
  const raw = c.req.param("number") ?? "";

  if (!/^[1-9]\d{0,9}$/.test(raw)) return null;

  return Number(raw);
};

export const presencePullsRoutes = new Hono<AppEnv>()
  .get("/presence-pulls", requireCapability("review"), async (c) => {
    try {
      c.header("Cache-Control", "no-store");
      return c.json({ items: await listOpenPulls() });
    } catch (error) {
      return failure(c, error);
    }
  })
  .get("/presence-pulls/:number", requireCapability("review"), async (c) => {
    const number = pullNumber(c);

    if (!number) return c.json({ error: "INVALID_PULL_NUMBER" }, 400);

    try {
      c.header("Cache-Control", "no-store");
      return c.json(await getPullDetail(number));
    } catch (error) {
      return failure(c, error);
    }
  })
  .post("/presence-pulls/:number/preview", requireCapability("review"), PREVIEW_RATE_LIMIT, async (c) => {
    const number = pullNumber(c);

    if (!number) return c.json({ error: "INVALID_PULL_NUMBER" }, 400);

    const body = PreviewBodySchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_REVIEW" }, 400);

    try {
      return c.json(
        await reviewPreview({
          verdict: body.data.verdict as PullVerdict,
          message: body.data.message
        })
      );
    } catch (error) {
      return failure(c, error);
    }
  })
  .post("/presence-pulls/:number/reviews", requireCapability("review"), async (c) => {
    const number = pullNumber(c);

    if (!number) return c.json({ error: "INVALID_PULL_NUMBER" }, 400);

    const body = ReviewBodySchema.safeParse(await jsonBody(c));

    if (!body.success) return c.json({ error: "INVALID_REVIEW" }, 400);

    try {
      return c.json(
        await submitPullReview({
          number,
          verdict: body.data.verdict as PullVerdict,
          comment: body.data.comment,
          headSha: body.data.headSha,
          reviewerId: accountOf(c).userId
        })
      );
    } catch (error) {
      return failure(c, error);
    }
  });