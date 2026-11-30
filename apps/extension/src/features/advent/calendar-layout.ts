export const CALENDAR_COLUMNS = 4;
export const CALENDAR_ROWS = 8;
const PAPERS = 5;
const PAPER_STEP = 3;

const PLACES: readonly (readonly [day: number, column: number, row: number, width: number, height: number])[] = [
  [7, 1, 1, 1, 1],
  [19, 2, 1, 1, 1],
  [12, 3, 1, 2, 1],
  [1, 1, 2, 2, 1],
  [23, 3, 2, 1, 1],
  [5, 4, 2, 1, 1],
  [14, 1, 3, 1, 1],
  [2, 2, 3, 1, 1],
  [11, 3, 3, 1, 1],
  [17, 4, 3, 1, 1],
  [21, 1, 4, 1, 1],
  [24, 2, 4, 2, 2],
  [4, 4, 4, 1, 1],
  [15, 1, 5, 1, 1],
  [8, 4, 5, 1, 1],
  [6, 1, 6, 2, 1],
  [3, 3, 6, 1, 1],
  [20, 4, 6, 1, 1],
  [16, 1, 7, 1, 1],
  [10, 2, 7, 1, 1],
  [18, 3, 7, 2, 1],
  [22, 1, 8, 1, 1],
  [9, 2, 8, 2, 1],
  [13, 4, 8, 1, 1]
];

export type CalendarDoor = {
  day: number;
  column: number;
  row: number;
  width: number;
  height: number;
  paper: number;
};

export const DOORS: CalendarDoor[] = PLACES.map(([day, column, row, width, height], index) => ({
  day,
  column,
  row,
  width,
  height,
  paper: (index * PAPER_STEP) % PAPERS
}));

export const paperOfDay = (day: number): number => (DOORS.find((door) => door.day === day)?.paper ?? -1) + 1;