import type { MatchPosition } from '../session/groupSession';

/** Such as "Semifinals". */
export function nameRound(round: number, roundCount: number): string {
  const name = nameLastRound(round, roundCount);
  if (!name) return `Round ${round + 1}`;
  return name === 'Final' ? name : `${name}s`;
}

/** Such as "Semifinal 2", or "Round 1, match 3". */
export function nameMatch({ round, slot }: MatchPosition, roundCount: number): string {
  const name = nameLastRound(round, roundCount);
  if (!name) return `Round ${round + 1}, match ${slot + 1}`;
  return name === 'Final' ? name : `${name} ${slot + 1}`;
}

/** The last three rounds have names of their own. */
function nameLastRound(round: number, roundCount: number): string | undefined {
  return ['Final', 'Semifinal', 'Quarterfinal'][roundCount - 1 - round];
}
