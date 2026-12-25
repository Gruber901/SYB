import type { Sides } from './games';

export const MIN_BRACKET_TEAMS = 3;
export const MAX_BRACKET_TEAMS = 16;

export type BracketMatch<Team> = {
  /** A side is missing until its team is known, and side B stays so in a bye. */
  sides: Partial<Sides<Team>>;
  /** Whether side A advances without playing. Only in the first round. */
  isBye: boolean;
};

export function canMakeBracket(teamCount: number): boolean {
  return teamCount >= MIN_BRACKET_TEAMS && teamCount <= MAX_BRACKET_TEAMS;
}

/**
 * Every round of a bracket between the teams, given with the top position first.
 * The winners of each two neighbouring matches meet in the next round. The top
 * positions get the byes. Check `canMakeBracket` first.
 */
export function arrangeRounds<Team>(teams: Team[]): BracketMatch<Team>[][] {
  const positions = arrangePositions(teams.length);
  let round = pairUp(positions).map(([a, b]): BracketMatch<Team> => {
    const sides = { a: teams[a - 1], b: teams[b - 1] };
    return { sides, isBye: sides.b === undefined };
  });
  const rounds = [round];
  while (round.length > 1) {
    round = pairUp(round).map(([a, b]) => ({
      sides: { a: advancingFrom(a), b: advancingFrom(b) },
      isBye: false,
    }));
    rounds.push(round);
  }
  return rounds;
}

function advancingFrom<Team>({ sides, isBye }: BracketMatch<Team>): Team | undefined {
  return isBye ? sides.a : undefined;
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
