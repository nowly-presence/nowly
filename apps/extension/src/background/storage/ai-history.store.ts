import { createSerialQueue } from "@/background/storage/serial-queue";
import { AI_HISTORY_KEY, AI_HISTORY_MAX, parseAiHistory, type AiHistory, type AiLogEntry } from "@/shared/builder/history";

const queue = createSerialQueue();

const read = async (): Promise<AiHistory> => parseAiHistory((await chrome.storage.local.get(AI_HISTORY_KEY))[AI_HISTORY_KEY]);

const write = (history: AiHistory): Promise<void> => chrome.storage.local.set({ [AI_HISTORY_KEY]: history });

export const loadAiHistory = (): Promise<AiHistory> => queue(read);

export const recordAiCall = (presenceId: string, entry: AiLogEntry): Promise<void> =>
  queue(async () => {
    const history = await read();

    const log = history[presenceId] ?? {
      calls: [],
      sentAt: 0
    };

    await write({
      ...history,
      [presenceId]: {
        ...log,
        calls: [...log.calls, entry].slice(-AI_HISTORY_MAX)
      }
    });
  });

export const markAiHistorySent = (presenceId: string, sentAt: number): Promise<void> =>
  queue(async () => {
    const history = await read();

    const log = history[presenceId];

    if (!log) return;

    await write({
      ...history,
      [presenceId]: {
        ...log,
        sentAt: Math.max(log.sentAt, sentAt)
      }
    });
  });