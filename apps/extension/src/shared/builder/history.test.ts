import { describe, expect, it } from "vitest";
import { clipLogText, parseAiHistory, unsentCalls, AI_HISTORY_TEXT_MAX } from "@/shared/builder/history";

const call = (at: number) => ({
  tool: "set_name",
  target: "Demo",
  status: "ok" as const,
  ms: 3,
  at,
  summary: "Named"
});

describe("AI history", () => {
  it("keeps valid logs and drops corrupted ones", () => {
    const history = parseAiHistory({
      good: {
        calls: [call(1)],
        sentAt: 0
      },
      bad: {
        calls: [{ tool: 1 }],
        sentAt: 0
      },
      worse: 4
    });
    expect(Object.keys(history)).toEqual(["good"]);
    expect(parseAiHistory("nope")).toEqual({});
  });

  it("returns only the calls after the last send", () => {
    expect(
      unsentCalls({
        calls: [
          call(1),
          call(5),
          call(9)
        ],
        sentAt: 5
      })
    ).toEqual([call(9)]);
    expect(unsentCalls(undefined)).toEqual([]);
  });

  it("clips long text", () => {
    expect(clipLogText("x".repeat(AI_HISTORY_TEXT_MAX + 50))).toHaveLength(AI_HISTORY_TEXT_MAX);
  });
});