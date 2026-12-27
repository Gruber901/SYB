import { Text } from 'react-native';

import type { PlayerView } from '../session/groupSession';
import { shared } from './style';

/** Says who last changed a game, if that is known. */
export function LastChangedBy({ player }: { player?: PlayerView }) {
  if (!player) return null;
  return <Text style={shared.small}>Last changed by {player.isYou ? 'you' : player.name}</Text>;
}
