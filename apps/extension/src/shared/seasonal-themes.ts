export type ThemedSeason = "winter";
export type SeasonOverride = ThemedSeason | "none";

const DECEMBER = 11;

export const SEASON_OVERRIDE_KEY = "seasonOverride";

export const isSeasonOverride = (value: unknown): value is SeasonOverride => value === "winter" || value === "none";

export const seasonForDate = (date: Date): ThemedSeason | null => (date.getMonth() === DECEMBER ? "winter" : null);

export const resolveSeason = ({ enabled, date, override }: {
  enabled: boolean;
  date: Date;
  override?: SeasonOverride | null;
}): ThemedSeason | null => {
  if (!enabled || override === "none") return null;

  return override ?? seasonForDate(date);
};

export const msUntilNextDay = (date: Date): number => {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return next.getTime() - date.getTime();
};

export const loadSeasonOverride = async (): Promise<SeasonOverride | null> => {
  const result = await chrome.storage.local.get(SEASON_OVERRIDE_KEY);

  const value: unknown = result[SEASON_OVERRIDE_KEY];
  return isSeasonOverride(value) ? value : null;
};

export const saveSeasonOverride = (override: SeasonOverride | null): Promise<void> =>
  override
    ? chrome.storage.local.set({ [SEASON_OVERRIDE_KEY]: override })
    : chrome.storage.local.remove(SEASON_OVERRIDE_KEY);