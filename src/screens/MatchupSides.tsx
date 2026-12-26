import { Text } from 'react-native';

import type { MatchupView, PlayerView } from '../session/groupSession';
import { shared } from './style';

type MatchupSidesProps = {
  matchup: MatchupView;
  /** Whether the matchup is over, so that nobody needs reminding to rotate. */
  isOver: boolean;
};

/** Who is on offense and defense in a matchup, once that is picked. */
export function MatchupSides({ matchup, isOver }: MatchupSidesProps) {
  const { sides, hasExtraReceiver } = matchup;
  if (!sides) return null;
  const list = (players: PlayerView[]) => players.map(({ name }) => name).join(', ') || 'nobody';
  return (
    <>
      <Text style={shared.body}>Offense: {list(sides.offense)}</Text>
      <Text style={shared.body}>Defense: {list(sides.defense)}</Text>
      {!isOver && hasExtraReceiver && (
        <Text style={shared.body}>A receiver sits out each play.</Text>
      )}
    </>
  );
}
