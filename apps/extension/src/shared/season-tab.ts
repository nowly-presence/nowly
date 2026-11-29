const DECEMBER = 11;

export type SeasonTab = "calendar" | "locker";

export const isAdventPeriod = (date: Date): boolean => date.getMonth() === DECEMBER;

export const seasonTab = ({ date, seasonal, choice, owned, preview = false }: {
  date: Date;
  seasonal: boolean;
  choice: boolean | undefined;
  owned: number;
  preview?: boolean;
}): SeasonTab | null => {
  if (choice === false) return null;
  if ((isAdventPeriod(date) || preview) && (choice === true || seasonal || preview)) return "calendar";

  return owned > 0 ? "locker" : null;
};