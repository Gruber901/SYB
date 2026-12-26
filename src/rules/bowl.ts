import { MAX_BRACKET_TEAMS } from './bracket';

/** The players in a Steve Young Bowl, each of whom is a quarterback. */
export const MIN_BOWL_PLAYERS = 4;
export const MAX_BOWL_PLAYERS = MAX_BRACKET_TEAMS;

export function canStartBowl(playerCount: number): boolean {
  return playerCount >= MIN_BOWL_PLAYERS && playerCount <= MAX_BOWL_PLAYERS;
}

/** Who plays besides the two quarterbacks, for a whole matchup. */
export type OffenseAndDefense<T> = { offense: T[]; defense: T[] };

/**
 * How many of the players who aren't quarterbacks go on offense. With an odd number,
 * offense gets the extra one, so a receiver sits out each play.
 */
export function countOffense(availableCount: number): number {
  return Math.ceil(availableCount / 2);
}

export function hasExtraReceiver(availableCount: number): boolean {
  return availableCount % 2 === 1;
}

/** Whether the offense is the right number of the players available, each only once. */
export function isValidOffense(offense: string[], available: string[]): boolean {
  return (
    offense.length === countOffense(available.length) &&
    new Set(offense).size === offense.length &&
    offense.every((id) => available.includes(id))
  );
}

/** Names two quarterbacks, in either order. In a bowl they can only meet once. */
export function pairKey(one: string, other: string): string {
  return [one, other].sort().join('-');
}

/**
 * Chooses a captain for every two quarterbacks who could meet, by their `pairKey`.
 * Going by who meets, rather than where, means that swapping places can't change who
 * is captain. `random` returns a number from 0 up to but not including 1.
 */
export function drawCaptains(
  quarterbackIds: string[],
  random: () => number,
): Record<string, string> {
  return Object.fromEntries(
    quarterbackIds.flatMap((one, index) =>
      quarterbackIds
        .slice(index + 1)
        .map((other) => [pairKey(one, other), random() < 0.5 ? one : other]),
    ),
  );
}
