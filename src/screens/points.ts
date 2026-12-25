import type { Score, Sides } from '../session/groupSession';

/** A score as it is typed: digits, or empty. */
export type Points = Sides<string>;

export function readPoints(score: Score | undefined): Points {
  return { a: `${score?.a ?? ''}`, b: `${score?.b ?? ''}` };
}

/** Returns nothing unless both sides have points. */
export function readScore({ a, b }: Points): Score | undefined {
  return a === '' || b === '' ? undefined : { a: Number(a), b: Number(b) };
}
