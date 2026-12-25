import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { GameView, GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { GameSummary } from './GameSummary';
import { SavingProblem } from './SavingProblem';
import { colors, shared } from './style';
import { useSaving } from './useSaving';

type RecentlyDeletedScreenProps = {
  session: GroupSession;
  /** The last one deleted first. */
  games: GameView[];
  onBack: () => void;
};

/** Lists deleted games, each with a button that returns it to History. */
export function RecentlyDeletedScreen(props: RecentlyDeletedScreenProps) {
  const { session, games, onBack } = props;
  const [hasRestored, setHasRestored] = useState(false);
  const saving = useSaving();

  async function restore(gameId: string) {
    setHasRestored(false);
    if (await saving.save(() => session.restoreGame(gameId))) setHasRestored(true);
  }

  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          Recently deleted
        </Text>
        <Text style={shared.body}>
          {games.length === 0
            ? 'No deleted games.'
            : 'These games don’t count. Restore one to return it to History.'}
        </Text>
        <View>
          {games.map((game) => (
            <View key={game.id} style={styles.game}>
              <GameSummary game={game} />
              {game.lastChangedBy && (
                <Text style={shared.body}>
                  Deleted by {game.lastChangedBy.isYou ? 'you' : game.lastChangedBy.name}
                </Text>
              )}
              <Button
                label="Restore"
                look="plain"
                disabled={saving.isSaving}
                onPress={() => restore(game.id)}
              />
            </View>
          ))}
        </View>
      </ScrollView>
      {hasRestored && (
        <Text role="status" style={shared.body}>
          The game is back in History.
        </Text>
      )}
      <SavingProblem saving={saving} failure="The game wasn’t restored." />
      <Button label="Back to History" look="plain" onPress={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  game: {
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
});
