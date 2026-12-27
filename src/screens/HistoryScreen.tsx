import { Text, View } from 'react-native';

import type { BracketView, GameView, GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { describeDate } from './calendarDate';
import { Choice } from './Choice';
import { GameSummary } from './GameSummary';
import { ListRow } from './ListRow';
import { Page, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { SwipeToDelete } from './SwipeToDelete';
import { useSaving } from './useSaving';

type HistoryScreenProps = {
  session: GroupSession;
  /** Newest first. */
  games: GameView[];
  /** The last one finished first. */
  finishedBrackets: BracketView[];
  /** Whether finished brackets are shown, rather than games. */
  showsBrackets: boolean;
  /** Whether to say that a game was just recorded, so that it isn’t recorded twice. */
  isGameSaved: boolean;
  /** Called when something else is done here, so that this isn't said any more. */
  onHideSaved: () => void;
  /** Whether there is anything to see in Recently deleted. */
  hasDeleted: boolean;
  onShowBrackets: (showsBrackets: boolean) => void;
  onOpen: (game: GameView) => void;
  onOpenBracket: (bracketId: string) => void;
  onOpenDeleted: () => void;
  onRecord: () => void;
};

/**
 * Lists past games by day, or finished brackets. Tapping a game opens it for editing, and
 * swiping it offers to delete it.
 */
export function HistoryScreen(props: HistoryScreenProps) {
  const { session, games, finishedBrackets, showsBrackets, isGameSaved, hasDeleted } = props;
  const { onHideSaved, onShowBrackets, onOpen, onOpenBracket, onOpenDeleted, onRecord } = props;
  const saving = useSaving();

  function deleteGame({ id }: GameView) {
    onHideSaved();
    saving.save(() => session.deleteGame(id));
  }

  return (
    <Page main={<Button label="Record game" onPress={onRecord} />}>
      <PageScroll title="History">
        {isGameSaved && (
          <Text role="status" style={shared.body}>
            ✓ Game saved
          </Text>
        )}
        <View role="group" aria-label="Show" style={shared.grid}>
          <Choice
            label="Games"
            isChosen={!showsBrackets}
            onPress={() => onShowBrackets(false)}
          />
          <Choice
            label="Finished brackets"
            isChosen={showsBrackets}
            onPress={() => onShowBrackets(true)}
          />
        </View>
        {showsBrackets ? (
          <View>
            {finishedBrackets.length === 0 && (
              <Text style={shared.body}>No finished brackets yet.</Text>
            )}
            {finishedBrackets.map(({ id, name, champion }) => (
              <ListRow
                key={id}
                name={name}
                note={`Won by ${champion!.players.map((player) => player.name).join(', ')}`}
                onPress={() => onOpenBracket(id)}
              />
            ))}
          </View>
        ) : (
          <>
            {games.length === 0 && <Text style={shared.body}>No games yet.</Text>}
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
                    <GameSummary game={game} />
                  </SwipeToDelete>
                ))}
              </View>
            ))}
          </>
        )}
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
