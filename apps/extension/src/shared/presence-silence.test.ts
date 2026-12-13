import { describe, expect, it } from "vitest";
import { isSilent, nextSilence, silenceKey, SILENT_AFTER_MINUTES, type Silence } from "@/shared/presence-silence";

describe("presence silence", () => {
  it("flags the same site and tab after several silent minutes and starts over otherwise", () => {
    const key = silenceKey(3, "youtube");
    let record: Silence | null = null;

    for (let minute = 1; minute < SILENT_AFTER_MINUTES; minute += 1) record = nextSilence(record, key);

    expect(isSilent(record, key)).toBe(false);
    record = nextSilence(record, key);
    expect(isSilent(record, key)).toBe(true);
    expect(isSilent(record, silenceKey(4, "youtube"))).toBe(false);
    expect(nextSilence(record, silenceKey(3, "netflix"))?.minutes).toBe(1);
    expect(nextSilence(record, null)).toBeNull();
  });
});