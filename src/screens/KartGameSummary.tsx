import { StyleSheet, Text, View } from 'react-native';

import type { GameView } from '../session/groupSession';
import { describeDate } from './calendarDate';
import { Icon } from './Icon';
import { colors, shared } from './style';

type KartGameSummaryProps = {
  game: GameView;
  /** Left out where the game is already under its day. */
  showsDate?: boolean;
};

/** Who got the ring in a Mario Kart game, then who else raced. */
export function KartGameSummary({ game, showsDate = false }: KartGameSummaryProps) {
  const { a: winners, b: others } = game.sides;
  const names = (players: { name: string }[]) => players.map(({ name }) => name).join(', ');
  return (
    <View style={styles.game}>
      <Icon name="ring" color={colors.kart} />
      <View style={styles.words}>
        {showsDate && <Text style={shared.small}>{describeDate(game.date)}</Text>}
        <View style={styles.winner}>
          <Text style={[shared.body, styles.name]}>{names(winners)}</Text>
          <Text style={[shared.body, styles.strong]}>Ring</Text>
        </View>
        <Text style={shared.body}>{names(others)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  game: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  words: { flex: 1, gap: 2 },
  winner: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  name: { flexShrink: 1, fontWeight: '800' },
  strong: { fontWeight: '800' },
});
