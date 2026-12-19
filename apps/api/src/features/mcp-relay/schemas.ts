import { z } from "zod";

const TOOLS_MAX = 200;
const NAME_MAX = 100;
const DESCRIPTION_MAX = 4000;
const ID_MAX = 100;
const TEXT_MAX = 20_000;
const IMAGE_MAX = 800_000;

export const RELAY_BODY_LIMIT = 1024 * 1024;

export const PollBodySchema = z.object({
  tools: z
    .array(
      z.object({
        name: z.string().min(1).max(NAME_MAX),
        description: z.string().max(DESCRIPTION_MAX),
        inputSchema: z.unknown()
      })
    )
    .max(TOOLS_MAX)
    .optional()
});

export const ResultBodySchema = z.object({
  callId: z.string().min(1).max(ID_MAX),
  result: z.discriminatedUnion("ok", [
    z.object({
      ok: z.literal(true),
      summary: z.string().max(TEXT_MAX),
      data: z.unknown().optional(),
      image: z.string().max(IMAGE_MAX).optional()
    }),
    z.object({
      ok: z.literal(false),
      error: z.string().max(TEXT_MAX)
    })
  ])
});