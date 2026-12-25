import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { GameView } from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { GameSummary } from './GameSummary';
import { colors, shared } from './style';

type HistoryScreenProps = {
  /** Newest first. */
  games: GameView[];
  /** Whether there is anything to see in Recently deleted. */
  hasDeleted: boolean;
  onOpen: (gameId: string) => void;
  onOpenDeleted: () => void;
  onRecord: () => void;
  onBack: () => void;
};

/** Lists past games. Tapping one opens it for editing. */
export function HistoryScreen(props: HistoryScreenProps) {
  const { games, hasDeleted, onOpen, onOpenDeleted, onRecord, onBack } = props;
  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          History
        </Text>
        {games.length === 0 && <Text style={shared.body}>No games yet.</Text>}
        <View>
          {games.map((game) => (
            <Pressable
              key={game.id}
              role="button"
              onPress={() => onOpen(game.id)}
              style={styles.row}
            >
              <GameSummary game={game} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
      {hasDeleted && (
        <Button label="Recently deleted" look="plain" onPress={onOpenDeleted} />
      )}
      <ButtonPair
        left={<Button label="Back" look="plain" onPress={onBack} />}
        right={<Button label="New game" onPress={onRecord} />}
      />
    </View>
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
});
