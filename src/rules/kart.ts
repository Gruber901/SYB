import type { GameResult, Score, Sides } from './games';

/** Who plays one game of Mario Kart. */
export const MIN_RACERS = 2;
export const MAX_RACERS = 4;

export function canRace(playerCount: number): boolean {
  return playerCount >= MIN_RACERS && playerCount <= MAX_RACERS;
}

/** Whether the winner is alone on side A, with every other racer on side B, and no score. */
export function isKartGame({
  sides,
  result,
  score,
}: {
  sides: Sides<string[]>;
  result: GameResult;
  score: Score | null;
}): boolean {
  const { a, b } = sides;
  return a.length === 1 && canRace(a.length + b.length) && result === 'a' && score === null;
}
