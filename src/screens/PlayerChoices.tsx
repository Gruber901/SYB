import { View } from 'react-native';

import type { PlayerView } from '../session/groupSession';
import { Choice } from './Choice';
import { shared } from './style';

type PlayerChoicesProps = {
  players: PlayerView[];
  isChosen: (player: PlayerView) => boolean;
  isDisabled?: (player: PlayerView) => boolean;
  onPress: (playerId: string) => void;
};

/** Players to tap, as large buttons in two columns. */
export function PlayerChoices({ players, isChosen, isDisabled, onPress }: PlayerChoicesProps) {
  return (
    <View style={shared.grid}>
      {players.map((player) => {
        const name = player.isYou ? `${player.name} (you)` : player.name;
        return (
          <Choice
            key={player.id}
            label={isChosen(player) ? `✓ ${name}` : name}
            accessibleLabel={name}
            isChosen={isChosen(player)}
            disabled={isDisabled?.(player)}
            onPress={() => onPress(player.id)}
          />
        );
      })}
    </View>
  );
}
