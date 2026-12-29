import { Text, View } from 'react-native';

import type { GameView, GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { describeDate } from './calendarDate';
import { GameSummary } from './GameSummary';
import { KartGameSummary } from './KartGameSummary';
import { type GroupLink, Page, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { SwipeToDelete } from './SwipeToDelete';
import { useSaving } from './useSaving';

type GamesScreenProps = {
  session: GroupSession;
  /** Whether they are Mario Kart games, which are recorded on Play instead. */
  isKart: boolean;
  /** Newest first. */
  games: GameView[];
  /** Whether to say that a game was just recorded, so that it isn’t recorded twice. */
  isGameSaved: boolean;
  /** Called when something else is done here, so that this isn't said any more. */
  onHideSaved: () => void;
  /** Whether there is anything to see in Recently deleted. */
  hasDeleted: boolean;
  onOpen: (game: GameView) => void;
  onOpenDeleted: () => void;
  onRecord: () => void;
  groupLink: GroupLink;
};

/**
 * Lists past games by day, those played in a bracket included. Tapping a game opens it
 * for editing, and swiping it offers to delete it.
 */
export function GamesScreen(props: GamesScreenProps) {
  const { session, isKart, games, isGameSaved, hasDeleted } = props;
  const { onHideSaved, onOpen, onOpenDeleted, onRecord, groupLink } = props;
  const saving = useSaving();

  function deleteGame({ id }: GameView) {
    onHideSaved();
    saving.save(() => session.deleteGame(id));
  }

  return (
    <Page
      group={groupLink}
      main={!isKart && <Button label="Record game" onPress={onRecord} />}
    >
      <PageScroll title={isKart ? 'History' : 'Games'} icon={isKart ? 'history' : 'game'}>
        {isGameSaved && (
          <Text role="status" style={shared.body}>
            ✓ Game saved
          </Text>
        )}
        {games.length === 0 && (
          <Text style={shared.body}>
            {isKart
              ? 'No games yet. Record one on Play.'
              : 'No games yet. A game is one contest between two sides. It counts on the leaderboard.'}
          </Text>
        )}
        {groupByDay(games).map((day) => (
          <View key={day[0].date}>
            <Text role="heading" aria-level={2} style={shared.heading}>
              {describeDate(day[0].date)}
            </Text>
            {day.map((game) => (
              <SwipeToDelete
                key={game.id}
                deleteLabel={`Delete game from ${describeDate(game.date)}`}
                disabled={saving.isSaving}
                onPress={() => onOpen(game)}
                // Not asked again, since it takes a swipe and a tap and can be undone.
                // One that clears later matches is deleted from its own page, which
                // lists them.
                onDelete={
                  game.laterMatches.length > 0
                    ? undefined
                    : () => deleteGame(game)
                }
              >
                {isKart ? <KartGameSummary game={game} /> : <GameSummary game={game} />}
              </SwipeToDelete>
            ))}
          </View>
        ))}
        {hasDeleted && (
          <Button label="Recently deleted" look="plain" onPress={onOpenDeleted} />
        )}
      </PageScroll>
      <SavingProblem saving={saving} failure="The game wasn’t deleted." />
    </Page>
  );
}

/** Games of the same day together, in the order given. */
function groupByDay(games: GameView[]): GameView[][] {
  const days: GameView[][] = [];
  for (const game of games) {
    const day = days[days.length - 1];
    if (day?.[0].date === game.date) day.push(game);
    else days.push([game]);
  }
  return days;
}
