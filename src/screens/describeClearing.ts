import type {
  BracketTeamView,
  BracketView,
  DriveChange,
  MatchPosition,
  Sides,
} from '../session/groupSession';
import { count } from './count';
import { nameMatch } from './matchNames';

/** Warns that the results of later matches will be cleared, listing them after `intro`. */
export function describeClearing(
  { rounds, teams }: BracketView,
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
    `They stop counting for everyone, and the matches can be played again${exceptForfeits(teams)}.`,
  ].join('\n');
}

/** Added once someone left a bowl, since their matches are forfeited instead. */
function exceptForfeits(teams: BracketTeamView[]): string {
  return teams.some(({ hasLeft }) => hasLeft)
    ? ', unless one of its quarterbacks left. Then the other one goes on'
    : '';
}

/** Warns what correcting a drive takes away, if anything. */
export function describeDriveChange(
  bowl: BracketView,
  quarterbacks: Sides<BracketTeamView>,
  { advancing, removedTries, matchesToClear }: DriveChange,
): string | undefined {
  const warnings = [];
  if (removedTries > 0) {
    const tries = count(removedTries, 'overtime try', 'overtime tries');
    warnings.push(`The matchup is then decided earlier, so ${tries} will be removed.`);
  }
  if (matchesToClear.length > 0) {
    const reason = advancing
      ? `${quarterbacks[advancing].name} will go on instead`
      : 'Nobody has won this matchup then';
    warnings.push(
      describeClearing(bowl, `${reason}, so these results will be cleared:`, matchesToClear),
    );
  }
  return warnings.length > 0 ? warnings.join('\n') : undefined;
}

/** Warns what deleting the result of a match does. */
export function describeDeletingResult(
  bracket: BracketView,
  laterMatches: MatchPosition[],
): string {
  if (laterMatches.length === 0) {
    return `Delete this result? It stops counting for everyone, and the match can be played again${exceptForfeits(bracket.teams)}.`;
  }
  return describeClearing(
    bracket,
    'Delete this result? These later results will be cleared with it:',
    laterMatches,
  );
}
