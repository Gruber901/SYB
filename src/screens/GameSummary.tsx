import { StyleSheet, Text, View } from 'react-native';

import type { GameView, SideKey } from '../session/groupSession';
import { describeDate } from './calendarDate';
import { nameMatch } from './matchNames';
import { shared } from './style';

type GameSummaryProps = {
  game: GameView;
  /** Left out where the game is already under its day. */
  showsDate?: boolean;
};

/** A game's sides and result, as shown in a list of games. */
export function GameSummary({ game, showsDate = false }: GameSummaryProps) {
  const { date, sides, result, score, bracketMatch } = game;
  const details = [
    showsDate && describeDate(date),
    result === 'tie' && 'Tie',
    bracketMatch &&
      `${bracketMatch.bracketName}, ${nameMatch(bracketMatch, bracketMatch.roundCount)}`,
  ].filter(Boolean);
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
      {details.length > 0 && <Text style={shared.small}>{details.join(' · ')}</Text>}
      {side('a')}
      {side('b')}
    </>
  );
}

const styles = StyleSheet.create({
  side: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  names: { flexShrink: 1 },
  winner: { fontWeight: '800' },
});
