import { MAX_BRACKET_TEAMS } from './bracket';
import { resultOfScore, type Score, type SideKey, type Sides } from './games';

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

/** Whether a receiver sits out each play, which one who is alone never does. */
export function hasExtraReceiver(availableCount: number): boolean {
  return availableCount > 1 && availableCount % 2 === 1;
}

/** Whether the offense is the right number of the players available, each only once. */
export function isValidOffense(offense: string[], available: string[]): boolean {
  return (
    offense.length === countOffense(available.length) &&
    new Set(offense).size === offense.length &&
    offense.every((id) => available.includes(id))
  );
}

/**
 * Who advances without playing because the other quarterback left, given everyone who
 * left in that order. If both did, the one who left last had already advanced.
 */
export function forfeitWinnerOf({ a, b }: Sides<string>, leftIds: string[]): SideKey | undefined {
  const [aLeft, bLeft] = [leftIds.indexOf(a), leftIds.indexOf(b)];
  if (aLeft === -1 && bLeft === -1) return undefined;
  if (aLeft === -1) return 'a';
  if (bLeft === -1) return 'b';
  return aLeft > bLeft ? 'a' : 'b';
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

/** Drives that each quarterback has before overtime. */
const DRIVES_EACH = 2;
const REGULATION_DRIVES = DRIVES_EACH * 2;

/**
 * A quarterback's turn on offense, which in overtime is a try from the 10-yard line.
 * The drives of a matchup are always listed in order, with overtime tries last.
 */
export type Drive = { side: SideKey; isTouchdown: boolean };

export function otherSide(side: SideKey): SideKey {
  return side === 'a' ? 'b' : 'a';
}

/** Which round of overtime a drive is in, from 1. `order` counts all drives from 0. */
export function overtimeRoundOf(order: number): number | undefined {
  if (order < REGULATION_DRIVES) return undefined;
  return Math.floor((order - REGULATION_DRIVES) / 2) + 1;
}

/** Whose drive comes after these, or nobody's once they decide the matchup. */
export function nextDriver(first: SideKey, drives: Drive[]): SideKey | undefined {
  if (isDecided(drives)) return undefined;
  return drives.length % 2 === 0 ? first : otherSide(first);
}

/** The touchdowns of each quarterback. */
export function countTouchdowns(drives: Drive[]): Score {
  const count = (side: SideKey) =>
    drives.filter((drive) => drive.side === side && drive.isTouchdown).length;
  return { a: count('a'), b: count('b') };
}

/** Whether the matchup is over: not level after regulation or a round of overtime. */
export function isDecided(drives: Drive[]): boolean {
  return isRoundComplete(drives.length) && resultOfScore(countTouchdowns(drives)) !== 'tie';
}

/** Whether `driveCount` drives are all of regulation, with any overtime in full rounds. */
function isRoundComplete(driveCount: number): boolean {
  return driveCount >= REGULATION_DRIVES && driveCount % 2 === 0;
}

/** Leaves out any drives after the one that decided the matchup. */
export function dropAfterDecided<T extends Drive>(drives: T[]): T[] {
  const last = drives.findIndex((_, index) => isDecided(drives.slice(0, index + 1)));
  return last === -1 ? drives : drives.slice(0, last + 1);
}

/**
 * Who wins a matchup if it ends after these drives. Nobody does until it is decided,
 * unless the quarterback with a drive left in regulation can't draw level.
 */
export function winnerAfter(drives: Drive[]): SideKey | undefined {
  const score = countTouchdowns(drives);
  const leader = resultOfScore(score);
  if (leader === 'tie') return undefined;
  if (isDecided(drives)) return leader;
  const behind = otherSide(leader);
  // None are left in overtime, where both always get their try.
  const left = DRIVES_EACH - drives.filter(({ side }) => side === behind).length;
  return left > 0 && score[behind] + left < score[leader] ? leader : undefined;
}
