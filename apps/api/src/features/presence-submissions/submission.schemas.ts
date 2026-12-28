import { FIELD_COMMENT_FIELD_MAX_LENGTH, FIELD_COMMENT_MAX_LENGTH, FIELD_COMMENT_PAGE_MAX_LENGTH, QUEUE_FILTERS, REVIEW_MESSAGE_MAX_LENGTH, REVIEW_VERDICTS, reviewIsValid } from "@nowly/presence-creator/creator-submission-policy";
import { z } from "zod";

export const SUBMISSION_BODY_LIMIT = 8 * 1024 * 1024;
export const SUBMISSIONS_PER_HOUR = 5;
export const PUBLISHED_DRAFTS_PER_HOUR = 30;
export const ANNOUNCEMENT_IMAGES_PER_MINUTE = 10;
export const FIELD_COMMENTS_MAX = 50;
const IDS_MAX = 50;
const ID_PATTERN = /^[a-f0-9]{24}$/;
const SLUG_PATTERN = /^[a-z0-9][a-z0-9.+!&'-]{0,63}$/;
const COMMIT_PATTERN = /^[a-f0-9]{7,40}$/;

const TEST_PAGES_MAX = 200;
const TEST_PAGE_NAME_MAX_LENGTH = 200;

const TestReportSchema = z.object({
  runs: z.number().int().positive(),
  pages: z
    .array(
      z.object({
        name: z.string().max(TEST_PAGE_NAME_MAX_LENGTH),
        status: z.enum(["passed", "failed", "manual", "untested"])
      })
    )
    .max(TEST_PAGES_MAX)
});

export const AI_CALLS_MAX = 1000;
const AI_TEXT_MAX = 200;

export const AiCallSchema = z.strictObject({
  tool: z.string().max(AI_TEXT_MAX),
  target: z.string().max(AI_TEXT_MAX),
  status: z.enum(["ok", "error"]),
  ms: z.number().int().nonnegative(),
  at: z.number().int().nonnegative(),
  summary: z.string().max(AI_TEXT_MAX)
});

export type AiCall = z.infer<typeof AiCallSchema>;

export const SubmitBodySchema = z.object({
  aiCalls: z.array(AiCallSchema).max(AI_CALLS_MAX).catch([]),
  test: TestReportSchema.optional().catch(undefined),
  definition: z.unknown(),
  translate: z.boolean().default(false),
  baseRevision: z.number().int().positive().optional(),
  assets: z.object({
    thumbnail: z.string(),
    logo: z.string(),
    icon: z.string(),
    thumbnailRightsConfirmed: z.literal(true)
  })
});

export const SubmissionIdsSchema = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean)
  )
  .pipe(z.array(z.string().regex(ID_PATTERN)).max(IDS_MAX));

const FieldCommentSchema = z.strictObject({
  field: z.string().min(1).max(FIELD_COMMENT_FIELD_MAX_LENGTH),
  page: z.string().min(1).max(FIELD_COMMENT_PAGE_MAX_LENGTH).optional(),
  message: z.string().trim().min(1).max(FIELD_COMMENT_MAX_LENGTH)
});

export const ReviewBodySchema = z
  .strictObject({
    revision: z.number().int().positive(),
    verdict: z.enum(REVIEW_VERDICTS),
    message: z.string().trim().max(REVIEW_MESSAGE_MAX_LENGTH).default(""),
    comments: z.array(FieldCommentSchema).max(FIELD_COMMENTS_MAX).default([])
  })
  .refine((review) => reviewIsValid(review.verdict, review.message, review.comments.length), "A message is required");

export const ProposalBodySchema = z.strictObject({
  revision: z.number().int().positive(),
  message: z.string().trim().min(1).max(REVIEW_MESSAGE_MAX_LENGTH),
  definition: z.unknown()
});

export const PublishBodySchema = z.strictObject({ revision: z.number().int().positive() });

export const QueueFilterSchema = z.strictObject({ status: z.enum(QUEUE_FILTERS).default("pending") });

export const PullRequestClosedWebhookSchema = z.strictObject({
  slug: z.string().regex(SLUG_PATTERN),
  pr: z.number().int().positive()
});

export const PublishedWebhookSchema = z.strictObject({
  slug: z.string().regex(SLUG_PATTERN),
  commit: z.string().regex(COMMIT_PATTERN),
  pr: z.number().int().positive()
});