import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type {
  DeletedBracketView,
  GameView,
  GroupSession,
  PlayerView,
  RestoreProblem,
} from '../session/groupSession';
import { Button } from './Button';
import { describeDate } from './calendarDate';
import { count } from './count';
import { GameSummary } from './GameSummary';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { colors, shared } from './style';
import { useSaving } from './useSaving';

type RecentlyDeletedScreenProps = {
  session: GroupSession;
  /** The last one deleted first. */
  games: GameView[];
  /** The last one deleted first. */
  brackets: DeletedBracketView[];
  back: PageLink;
};

const RESTORE_PROBLEMS: Record<RestoreProblem, string> = {
  'bracket-deleted': 'Its bracket is deleted. Restore it first, from “Recently deleted” in Brackets.',
  'later-match-played':
    'Can’t be restored: a quarterback left the bowl, and a later match was already played.',
  'matchup-changed':
    'Can’t be restored for now: its matchup went on or was played again, or its sides were picked again.',
  'sides-changed':
    'Can’t be restored for now: an earlier result or the order of the bracket changed, so it no longer fits its match.',
};

/** Lists deleted brackets or games, whichever are given, each with a button that restores it. */
export function RecentlyDeletedScreen(props: RecentlyDeletedScreenProps) {
  const { session, games, brackets, back } = props;
  const [restored, setRestored] = useState<string>();
  const saving = useSaving();

  async function restore(action: () => Promise<void>, message: string) {
    setRestored(undefined);
    if (await saving.save(action)) setRestored(message);
  }

  const deletedBy = (player: PlayerView | undefined) =>
    player && (
      <Text style={shared.small}>Deleted by {player.isYou ? 'you' : player.name}</Text>
    );

  return (
    <Page back={back}>
      <PageScroll title="Recently deleted">
        <Text style={shared.body}>
          {games.length === 0 && brackets.length === 0
            ? 'Nothing here.'
            : 'These don’t count on the leaderboard until they are restored.'}
        </Text>
        {brackets.length > 0 && (
          <View>
            <Text role="heading" aria-level={2} style={shared.heading}>
              Brackets
            </Text>
            {brackets.map(({ id, name, gameCount, deletedBy: player }) => (
              <View key={id} style={[shared.titleRow, styles.item]}>
                <View style={[shared.besideButton, styles.details]}>
                  <Text style={[shared.body, styles.name]}>{name}</Text>
                  <Text style={shared.small}>
                    {gameCount === 0 ? 'No games' : `With ${count(gameCount, 'game')}`}
                  </Text>
                  {deletedBy(player)}
                </View>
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
                        : 'The bracket is back in Brackets, and its games count again.',
                    )
                  }
                />
              </View>
            ))}
          </View>
        )}
        {games.length > 0 && (
          <View>
            <Text role="heading" aria-level={2} style={shared.heading}>
              Games
            </Text>
            {games.map((game) => (
              <View key={game.id} style={[shared.titleRow, styles.item]}>
                <View style={[shared.besideButton, styles.details]}>
                  <GameSummary game={game} showsDate />
                  {deletedBy(game.lastChangedBy)}
                  {game.restoreProblem && (
                    <Text style={shared.body}>{RESTORE_PROBLEMS[game.restoreProblem]}</Text>
                  )}
                </View>
                {!game.restoreProblem && (
                  <Button
                    label="Restore"
                    accessibleLabel={`Restore game from ${describeDate(game.date)}`}
                    look="plain"
                    disabled={saving.isSaving}
                    onPress={() =>
                      restore(
                        () => session.restoreGame(game.id),
                        'The game is back in Games.',
                      )
                    }
                  />
                )}
              </View>
            ))}
          </View>
        )}
      </PageScroll>
      {restored && (
        <Text role="status" style={shared.body}>
          {restored}
        </Text>
      )}
      <SavingProblem saving={saving} failure="It wasn’t restored." />
    </Page>
  );
}

const styles = StyleSheet.create({
  name: { fontWeight: '700' },
  details: { gap: 2 },
  item: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
});
