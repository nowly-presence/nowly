export const NEW_YEAR_YEAR = 2027;
export const NEW_YEAR_KEY = "newYear2027Seen";
export const NEW_YEAR_REPLAY_EVENT = "nowly:new-year-replay";
export const NEW_YEAR_COUNTDOWN_PREVIEW_KEY = "newYearCountdownPreview";
export const NEW_YEAR_COUNTDOWN_PREVIEW_EVENT = "nowly:new-year-countdown-preview";

const DECEMBER = 11;
const SECONDS_PER_DAY = 86_400;
const SECONDS_PER_HOUR = 3_600;
const SECONDS_PER_MINUTE = 60;
const MILLISECONDS_PER_SECOND = 1_000;

export type NewYearCountdown = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export type NewYearCountdownPreview = {
  remainingMs: number;
  setAt: number;
};

export const newYearStart = (year: number): Date => new Date(year, 0, 1, 0, 0, 0, 0);

const celebrationEnd = (): Date => new Date(NEW_YEAR_YEAR, 0, 31, 23, 59, 59, 999);

export const isNewYearWindow = (date: Date): boolean => {
  const time = date.getTime();
  return time >= newYearStart(NEW_YEAR_YEAR).getTime() && time <= celebrationEnd().getTime();
};

export const isNewYearCountdownWindow = (date: Date): boolean => {
  const time = date.getTime();
  return time >= new Date(NEW_YEAR_YEAR - 1, 11, 1, 0, 0, 0, 0).getTime() && time <= celebrationEnd().getTime();
};

export const countdownUntilNewYear = (date: Date): NewYearCountdown | null => {
  if (date.getMonth() !== DECEMBER) return null;

  const remaining = newYearStart(date.getFullYear() + 1).getTime() - date.getTime();

  if (remaining <= 0) return null;

  const totalSeconds = Math.floor(remaining / MILLISECONDS_PER_SECOND);
  const days = Math.floor(totalSeconds / SECONDS_PER_DAY);
  const hours = Math.floor((totalSeconds % SECONDS_PER_DAY) / SECONDS_PER_HOUR);
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;

  return { days, hours, minutes, seconds };
};

export const secondsUntilNewYear = (date: Date): number | null => {
  if (date.getMonth() !== DECEMBER) return null;

  const remaining = newYearStart(date.getFullYear() + 1).getTime() - date.getTime();
  return remaining > 0 ? Math.ceil(remaining / MILLISECONDS_PER_SECOND) : null;
};

export const isNewYearCountdownPreview = (value: unknown): value is NewYearCountdownPreview => {
  if (!value || typeof value !== "object") return false;

  const preview = value as Partial<NewYearCountdownPreview>;
  return typeof preview.remainingMs === "number" && typeof preview.setAt === "number";
};

export const loadNewYearCountdownPreview = async (): Promise<NewYearCountdownPreview | null> => {
  const result = await chrome.storage.local.get(NEW_YEAR_COUNTDOWN_PREVIEW_KEY);
  return isNewYearCountdownPreview(result[NEW_YEAR_COUNTDOWN_PREVIEW_KEY]) ? result[NEW_YEAR_COUNTDOWN_PREVIEW_KEY] : null;
};

export const setNewYearCountdownPreview = async (remainingMs: number): Promise<void> => {
  await chrome.storage.local.set({
    [NEW_YEAR_COUNTDOWN_PREVIEW_KEY]: {
      remainingMs,
      setAt: Date.now()
    }
  });
  window.dispatchEvent(new Event(NEW_YEAR_COUNTDOWN_PREVIEW_EVENT));
};

export const clearNewYearCountdownPreview = async (): Promise<void> => {
  await chrome.storage.local.remove(NEW_YEAR_COUNTDOWN_PREVIEW_KEY);
  window.dispatchEvent(new Event(NEW_YEAR_COUNTDOWN_PREVIEW_EVENT));
};

export const loadNewYearSeen = async (): Promise<boolean> => {
  const result = await chrome.storage.local.get(NEW_YEAR_KEY);
  return result[NEW_YEAR_KEY] === true;
};

export const markNewYearSeen = (): Promise<void> => chrome.storage.local.set({ [NEW_YEAR_KEY]: true });

export const resetNewYearSeen = (): Promise<void> => chrome.storage.local.remove(NEW_YEAR_KEY);

export const requestNewYearReplay = async (): Promise<void> => {
  await resetNewYearSeen();
  window.dispatchEvent(new Event(NEW_YEAR_REPLAY_EVENT));
};