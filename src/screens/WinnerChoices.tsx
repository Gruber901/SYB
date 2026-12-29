import { Text, View } from 'react-native';

import { canRace, type PlayerView } from '../session/groupSession';
import { PlayerChoices } from './PlayerChoices';
import { shared } from './style';

type WinnerChoicesProps = {
  racers: PlayerView[];
  winner?: PlayerView;
  onChoose: (playerId: string) => void;
};

/** Which of the racers gets the ring. Shown once there are enough of them, and not too many. */
export function WinnerChoices({ racers, winner, onChoose }: WinnerChoicesProps) {
  if (!canRace(racers.length)) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text role="heading" style={shared.heading}>
        Who gets the ring?
      </Text>
      <PlayerChoices
        players={racers}
        isChosen={(player) => player === winner}
        onPress={onChoose}
      />
    </View>
  );
}
