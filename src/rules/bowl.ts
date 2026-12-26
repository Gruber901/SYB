import { MAX_BRACKET_TEAMS } from './bracket';
import { resultOfScore, type Score, type SideKey } from './games';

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

/** Drives that each quarterback has in a matchup. `firestore.rules` limits them too. */
const DRIVES_EACH = 2;

/** A quarterback's turn on offense. The drives of a matchup are always listed in order. */
export type Drive = { side: SideKey; isTouchdown: boolean };

export function otherSide(side: SideKey): SideKey {
  return side === 'a' ? 'b' : 'a';
}

/** Whose drive comes after `driveCount` others, or nobody's once each has had theirs. */
export function nextDriver(first: SideKey, driveCount: number): SideKey | undefined {
  if (hasAllDrives(driveCount)) return undefined;
  return driveCount % 2 === 0 ? first : otherSide(first);
}

export function hasAllDrives(driveCount: number): boolean {
  return driveCount >= DRIVES_EACH * 2;
}

/** The touchdowns of each quarterback. */
export function countTouchdowns(drives: Drive[]): Score {
  const count = (side: SideKey) =>
    drives.filter((drive) => drive.side === side && drive.isTouchdown).length;
  return { a: count('a'), b: count('b') };
}

/**
 * Who wins a matchup if it ends after these drives. Nobody does while it is level, or
 * while drives are left, unless the quarterback with one left can't draw level.
 */
export function winnerAfter(drives: Drive[]): SideKey | undefined {
  const score = countTouchdowns(drives);
  const leader = resultOfScore(score);
  if (leader === 'tie') return undefined;
  if (hasAllDrives(drives.length)) return leader;
  const behind = otherSide(leader);
  const left = DRIVES_EACH - drives.filter(({ side }) => side === behind).length;
  return left > 0 && score[behind] + left < score[leader] ? leader : undefined;
}
