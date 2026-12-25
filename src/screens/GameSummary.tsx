import { StyleSheet, Text, View } from 'react-native';

import type { GameView, SideKey } from '../session/groupSession';
import { describeDate } from './calendarDate';
import { nameMatch } from './matchNames';
import { colors, shared } from './style';

/** A game's date, sides and result, as shown in a list of games. */
export function GameSummary({ game }: { game: GameView }) {
  const { date, sides, result, score, bracketMatch } = game;
  const side = (key: SideKey) => (
    <View style={styles.side}>
      <Text style={[shared.body, styles.names, result === key && styles.winner]}>
        {sides[key].map(({ name }) => name).join(', ')}
      </Text>
      <Text style={[shared.body, result === key && styles.winner]}>
        {result === key && (score ? 'Won ' : 'Won')}
        {score?.[key]}
      </Text>
    </View>
  );
  return (
    <>
      <Text style={styles.date}>
        {describeDate(date)}
        {result === 'tie' && ' · Tie'}
        {bracketMatch &&
          ` · ${bracketMatch.bracketName}, ${nameMatch(bracketMatch, bracketMatch.roundCount)}`}
      </Text>
      {side('a')}
      {side('b')}
    </>
  );
}

const styles = StyleSheet.create({
  date: { fontSize: 15, color: colors.text },
  side: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  names: { flexShrink: 1 },
  winner: { fontWeight: '800' },
});
