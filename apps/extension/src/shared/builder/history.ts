import { z } from "zod";

export const AI_HISTORY_KEY = "aiHistory";

export const AI_HISTORY_MAX = 1000;

export const AI_HISTORY_TEXT_MAX = 200;

const AiLogEntrySchema = z.object({
  tool: z.string().max(AI_HISTORY_TEXT_MAX),
  target: z.string().max(AI_HISTORY_TEXT_MAX),
  status: z.enum(["ok", "error"]),
  ms: z.number().int().nonnegative(),
  at: z.number().int().nonnegative(),
  summary: z.string().max(AI_HISTORY_TEXT_MAX)
});

const AiPresenceLogSchema = z.object({
  calls: z.array(AiLogEntrySchema),
  sentAt: z.number().int().nonnegative()
});

const AiHistorySchema = z.record(z.string(), AiPresenceLogSchema);

export type AiLogEntry = z.infer<typeof AiLogEntrySchema>;

export type AiPresenceLog = z.infer<typeof AiPresenceLogSchema>;

export type AiHistory = z.infer<typeof AiHistorySchema>;

export const parseAiHistory = (value: unknown): AiHistory => {
  const parsed = AiHistorySchema.safeParse(value);

  if (parsed.success) return parsed.data;

  return Object.fromEntries(
    Object.entries(value && typeof value === "object" ? value : {}).flatMap(([id, log]) => {
      const entry = AiPresenceLogSchema.safeParse(log);
      return entry.success ? [[id, entry.data]] : [];
    })
  );
};

export const unsentCalls = (log: AiPresenceLog | undefined): AiLogEntry[] => (log ? log.calls.filter((call) => call.at > log.sentAt) : []);

export const clipLogText = (value: string): string => (value.length > AI_HISTORY_TEXT_MAX ? value.slice(0, AI_HISTORY_TEXT_MAX) : value);