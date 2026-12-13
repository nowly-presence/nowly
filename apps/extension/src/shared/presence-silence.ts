export const SILENT_AFTER_MINUTES = 5;

export type Silence = {
  key: string;
  minutes: number;
};

export const silenceKey = (tabId: number, slug: string): string => `${tabId}:${slug}`;

export const nextSilence = (previous: Silence | null, key: string | null): Silence | null =>
  key === null ? null : { key, minutes: previous?.key === key ? previous.minutes + 1 : 1 };

export const isSilent = (record: Silence | null, key: string): boolean => record?.key === key && record.minutes >= SILENT_AFTER_MINUTES;