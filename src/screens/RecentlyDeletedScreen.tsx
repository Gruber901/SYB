import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type {
  DeletedBracketView,
  GameView,
  GroupSession,
  PlayerView,
  RestoreProblem,
} from '../session/groupSession';
import { Button } from './Button';
import { count } from './count';
import { GameSummary } from './GameSummary';
import { SavingProblem } from './SavingProblem';
import { colors, shared } from './style';
import { useSaving } from './useSaving';

type RecentlyDeletedScreenProps = {
  session: GroupSession;
  /** The last one deleted first. */
  games: GameView[];
  /** The last one deleted first. */
  brackets: DeletedBracketView[];
  onBack: () => void;
};

const RESTORE_PROBLEMS: Record<RestoreProblem, string> = {
  'bracket-deleted': 'Its bracket is deleted. Restore the bracket first.',
  'later-match-played':
    'Can’t be restored: a quarterback left the bowl, and a later match was already played.',
  'matchup-changed':
    'Can’t be restored for now: its matchup went on or was played again, or its sides were picked again.',
  'sides-changed':
    'Can’t be restored for now: an earlier result or the order of the bracket changed, so it no longer fits its match.',
};

/** Lists deleted brackets and games, each with a button that restores it. */
export function RecentlyDeletedScreen(props: RecentlyDeletedScreenProps) {
  const { session, games, brackets, onBack } = props;
  const [restored, setRestored] = useState<string>();
  const saving = useSaving();

  async function restore(action: () => Promise<void>, message: string) {
    setRestored(undefined);
    if (await saving.save(action)) setRestored(message);
  }

  const deletedBy = (player: PlayerView | undefined) =>
    player && (
      <Text style={shared.body}>Deleted by {player.isYou ? 'you' : player.name}</Text>
    );
  const hasBoth = games.length > 0 && brackets.length > 0;

  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          Recently deleted
        </Text>
        <Text style={shared.body}>
          {games.length === 0 && brackets.length === 0
            ? 'Nothing here.'
            : 'These don’t count on the leaderboard until they are restored.'}
        </Text>
        {brackets.length > 0 && (
          <View>
            <Text style={shared.heading}>Brackets</Text>
            {brackets.map(({ id, name, gameCount, deletedBy: player }) => (
              <View key={id} style={styles.item}>
                <Text style={[shared.body, styles.name]}>{name}</Text>
                <Text style={shared.body}>
                  {gameCount === 0 ? 'No games' : `With ${count(gameCount, 'game')}`}
                </Text>
                {deletedBy(player)}
                <Button
                  label="Restore"
                  accessibleLabel={`Restore ${name}`}
                  look="plain"
                  disabled={saving.isSaving}
                  onPress={() =>
                    restore(
                      () => session.restoreBracket(id),
                      gameCount === 0
                        ? 'The bracket is back in Brackets.'
                        : 'The bracket is back in Brackets, and its games in History.',
                    )
                  }
                />
              </View>
            ))}
          </View>
        )}
        <View>
          {hasBoth && <Text style={shared.heading}>Games</Text>}
          {games.map((game) => (
            <View key={game.id} style={styles.item}>
              <GameSummary game={game} />
              {deletedBy(game.lastChangedBy)}
              {game.restoreProblem ? (
                <Text style={shared.body}>{RESTORE_PROBLEMS[game.restoreProblem]}</Text>
              ) : (
                <Button
                  label="Restore"
                  look="plain"
                  disabled={saving.isSaving}
                  onPress={() =>
                    restore(
                      () => session.restoreGame(game.id),
                      'The game is back in History.',
                    )
                  }
                />
              )}
            </View>
          ))}
        </View>
      </ScrollView>
      {restored && (
        <Text role="status" style={shared.body}>
          {restored}
        </Text>
      )}
      <SavingProblem saving={saving} failure="It wasn’t restored." />
      <Button label="Back to History" look="plain" onPress={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  name: { fontWeight: '800' },
  item: {
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
});
