import type { BracketView, MatchPosition } from '../session/groupSession';
import { nameMatch } from './matchNames';

/** Warns that the results of later matches will be cleared, listing them after `intro`. */
export function describeClearing(
  { rounds }: BracketView,
  intro: string,
  cleared: MatchPosition[],
): string {
  const matches = cleared.map((later) => {
    const { sides } = rounds[later.round][later.slot];
    return `• ${nameMatch(later, rounds.length)}: ${sides.a!.name} against ${sides.b!.name}`;
  });
  return [
    intro,
    ...matches,
    'They stop counting for everyone, and the matches can be played again.',
  ].join('\n');
}

/** Warns what deleting the result of a match does. */
export function describeDeletingResult(
  bracket: BracketView,
  laterMatches: MatchPosition[],
): string {
  if (laterMatches.length === 0) {
    return 'Delete this result? It stops counting for everyone, and the match can be played again.';
  }
  return describeClearing(
    bracket,
    'Delete this result? These later results will be cleared with it:',
    laterMatches,
  );
}
