import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { GameView, SideKey } from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { describeDate } from './calendarDate';
import { colors, shared } from './style';

type HistoryScreenProps = {
  /** Newest first. */
  games: GameView[];
  onOpen: (gameId: string) => void;
  onRecord: () => void;
  onBack: () => void;
};

/** Lists past games. Tapping one opens it for editing. */
export function HistoryScreen({ games, onOpen, onRecord, onBack }: HistoryScreenProps) {
  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          History
        </Text>
        {games.length === 0 && <Text style={shared.body}>No games yet.</Text>}
        <View>
          {games.map((game) => (
            <GameRow key={game.id} game={game} onPress={() => onOpen(game.id)} />
          ))}
        </View>
      </ScrollView>
      <ButtonPair
        left={<Button label="Back" look="plain" onPress={onBack} />}
        right={<Button label="New game" onPress={onRecord} />}
      />
    </View>
  );
}

function GameRow({ game, onPress }: { game: GameView; onPress: () => void }) {
  const { date, sides, result, score } = game;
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
    <Pressable role="button" onPress={onPress} style={styles.row}>
      <Text style={styles.date}>
        {describeDate(date)}
        {result === 'tie' && ' · Tie'}
      </Text>
      {side('a')}
      {side('b')}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    paddingVertical: 12,
    gap: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  date: { fontSize: 18, color: colors.text },
  side: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  names: { flexShrink: 1 },
  winner: { fontWeight: '800' },
});
