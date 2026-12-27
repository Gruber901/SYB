/** Something for each of a game's two sides. */
export type Sides<T> = { a: T; b: T };

export type SideKey = keyof Sides<unknown>;

export type GameResult = SideKey | 'tie';

export type Score = Sides<number>;

/** Everyone in a game, side A first. */
export function bothSides<T>({ a, b }: Sides<T[]>): T[] {
  return [...a, ...b];
}

export function resultOfScore({ a, b }: Score): GameResult {
  if (a === b) return 'tie';
  return a > b ? 'a' : 'b';
}

/** The calendar date at `time` where this phone is, such as "2026-12-25". */
export function toCalendarDate(time: Date): string {
  const parts = [time.getFullYear(), time.getMonth() + 1, time.getDate()];
  return parts.map((part) => String(part).padStart(2, '0')).join('-');
}

/** Whether `date` is written like "2026-12-25" and is a day that exists. */
export function isCalendarDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const time = new Date(`${date}T00:00:00Z`);
  // A day such as February 30 rolls over into the next month.
  return !Number.isNaN(time.getTime()) && time.toISOString().startsWith(date);
}

/** Calendar dates, such as "2026-12-25". Both are part of the range. */
export type DateRange = { from: string; to: string };

export function isWithin(date: string, { from, to }: DateRange): boolean {
  // Written this way, dates sort as text.
  return from <= date && date <= to;
}

/** What the leaderboard can cover: everything, or up to today from this long ago. */
export type Period = 'all' | 'week' | 'month' | 'year';

/**
 * The first date of a period that ends today: the same day a week, month or year
 * earlier, or the last day of that month if it is too short.
 */
export function startOfPeriod(period: Exclude<Period, 'all'>, today: string): string {
  const [year, month, day] = today.split('-').map(Number);
  // In UTC, so that a clock change can't move it to another day.
  const write = (time: number) => new Date(time).toISOString().slice(0, 10);
  if (period === 'week') return write(Date.UTC(year, month - 1, day - 7));
  const startMonth = month - 1 - (period === 'month' ? 1 : 12);
  // Day 0 is the last day of the month before.
  const lastDay = new Date(Date.UTC(year, startMonth + 1, 0)).getUTCDate();
  return write(Date.UTC(year, startMonth, Math.min(day, lastDay)));
}

/** Whether both sides have whole numbers of points, from 0 up. */
export function isValidScore({ a, b }: Score): boolean {
  return [a, b].every(isCount);
}

/** Whether `value` is a whole number from 0 up. */
export function isCount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Whether the same people are on the same sides, in any order. */
export function areSameSides(one: Sides<string[]>, other: Sides<string[]>): boolean {
  const isSame = (a: string[], b: string[]) =>
    a.length === b.length && a.every((id) => b.includes(id));
  return isSame(one.a, other.a) && isSame(one.b, other.b);
}

/** Whether both sides have someone, and nobody is listed twice. */
export function areValidSides(sides: Sides<string[]>): boolean {
  const all = bothSides(sides);
  return sides.a.length > 0 && sides.b.length > 0 && new Set(all).size === all.length;
}
