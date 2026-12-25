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
