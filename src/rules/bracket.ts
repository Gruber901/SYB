import type { GameResult, SideKey, Sides } from './games';

export const MIN_BRACKET_TEAMS = 3;
export const MAX_BRACKET_TEAMS = 16;

/** Where a match is in its bracket. Both count from 0, the slot from the top. */
export type MatchPosition = { round: number; slot: number };

export type BracketMatch<Team, Game> = {
  /** A side is missing until its team is known, and side B stays so in a bye. */
  sides: Partial<Sides<Team>>;
  /** Whether side A advances without playing. Only in the first round. */
  isBye: boolean;
  /** The game that decided the match, once it is played. */
  game?: Game;
  /** Who advances without a game because the other side left. Only in a bowl. */
  forfeitWinner?: SideKey;
};

export function canMakeBracket(teamCount: number): boolean {
  return teamCount >= MIN_BRACKET_TEAMS && teamCount <= MAX_BRACKET_TEAMS;
}

/**
 * Every round of a bracket between the teams, given with the top position first.
 * The winners of each two neighbouring matches meet in the next round. The top
 * positions get the byes. `findGame` returns the game between the two teams in a
 * match, if they have played it. If not, `findForfeitWinner` returns who advances
 * anyway, if anyone does. Check `canMakeBracket` first.
 */
export function arrangeRounds<Team, Game extends { result: GameResult }>(
  teams: Team[],
  findGame: (position: MatchPosition, sides: Sides<Team>) => Game | undefined,
  findForfeitWinner: (sides: Sides<Team>) => SideKey | undefined,
): BracketMatch<Team, Game>[][] {
  const arrange = (sides: Partial<Sides<Team>>, position: MatchPosition) => {
    const { a, b } = sides;
    const isBye = position.round === 0 && b === undefined;
    if (a === undefined || b === undefined) return { sides, isBye };
    const game = findGame(position, { a, b });
    return { sides, isBye, game, forfeitWinner: game ? undefined : findForfeitWinner({ a, b }) };
  };
  const positions = arrangePositions(teams.length);
  let matches = pairUp(positions).map(([a, b], slot) =>
    arrange({ a: teams[a - 1], b: teams[b - 1] }, { round: 0, slot }),
  );
  const rounds = [matches];
  while (matches.length > 1) {
    matches = pairUp(matches).map(([a, b], slot) =>
      arrange({ a: advancingFrom(a), b: advancingFrom(b) }, { round: rounds.length, slot }),
    );
    rounds.push(matches);
  }
  return rounds;
}

/** The team that goes on from a match, or wins the bracket if it is the final. */
export function advancingFrom<Team, Game extends { result: GameResult }>({
  sides,
  isBye,
  game,
  forfeitWinner,
}: BracketMatch<Team, Game>): Team | undefined {
  if (isBye) return sides.a;
  if (forfeitWinner) return sides[forfeitWinner];
  return game && game.result !== 'tie' ? sides[game.result] : undefined;
}

/** The match that the winner of the one at `position` plays in. */
function nextPosition({ round, slot }: MatchPosition): MatchPosition {
  return { round: round + 1, slot: Math.floor(slot / 2) };
}

/**
 * The later matches that depend on who won the one at `position`, the next one first, as
 * far as both sides are known. Any of them may be unplayed or forfeited.
 */
export function listLaterMatches<Team, Game>(
  rounds: BracketMatch<Team, Game>[][],
  position: MatchPosition,
): { position: MatchPosition; match: BracketMatch<Team, Game> }[] {
  const next = nextPosition(position);
  const match = rounds[next.round]?.[next.slot];
  // Nothing after a match without both sides can have been played.
  if (match?.sides.a === undefined || match.sides.b === undefined) return [];
  return [{ position: next, match }, ...listLaterMatches(rounds, next)];
}

export function isSamePosition(one: MatchPosition, other: MatchPosition): boolean {
  return one.round === other.round && one.slot === other.slot;
}

/** The match whose winner becomes the given side of the one at `position`. */
export function previousPosition(
  { round, slot }: MatchPosition,
  side: SideKey,
): MatchPosition {
  return { round: round - 1, slot: slot * 2 + (side === 'a' ? 0 : 1) };
}

/**
 * The positions in the order they are drawn, as many as the next power of two.
 * The best two can only meet in the final, the best four in the semifinals and so on.
 */
function arrangePositions(teamCount: number): number[] {
  let positions = [1];
  while (positions.length < teamCount) {
    // Each one meets the position as far from the bottom as it is from the top.
    const opposite = positions.length * 2 + 1;
    positions = positions.flatMap((position) => [position, opposite - position]);
  }
  return positions;
}

function pairUp<T>(items: T[]): [T, T][] {
  return Array.from({ length: items.length / 2 }, (_, pair) => [
    items[pair * 2],
    items[pair * 2 + 1],
  ]);
}
