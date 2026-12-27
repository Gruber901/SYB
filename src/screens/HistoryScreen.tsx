import { ScrollView, Text, View } from 'react-native';

import type { BracketView, GameView, GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { describeDate } from './calendarDate';
import { GameSummary } from './GameSummary';
import { ListRow } from './ListRow';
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
  /** Whether there is anything to see in Recently deleted. */
  hasDeleted: boolean;
  onOpen: (game: GameView) => void;
  onOpenBracket: (bracketId: string) => void;
  onOpenDeleted: () => void;
  onRecord: () => void;
  onBack: () => void;
};

/**
 * Lists finished brackets and past games. Tapping a game opens it for editing, and
 * swiping it offers to delete it.
 */
export function HistoryScreen(props: HistoryScreenProps) {
  const { session, games, finishedBrackets, hasDeleted } = props;
  const { onOpen, onOpenBracket, onOpenDeleted, onRecord, onBack } = props;
  const saving = useSaving();
  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          History
        </Text>
        {games.length === 0 && <Text style={shared.body}>No games yet.</Text>}
        {finishedBrackets.length > 0 && (
          <View>
            <Text style={shared.heading}>Finished brackets</Text>
            {finishedBrackets.map(({ id, name, champion }) => (
              <ListRow
                key={id}
                name={name}
                note={`Won by ${champion!.players.map((player) => player.name).join(', ')}`}
                onPress={() => onOpenBracket(id)}
              />
            ))}
          </View>
        )}
        <View>
          {finishedBrackets.length > 0 && <Text style={shared.heading}>Games</Text>}
          {games.map((game) => (
            <SwipeToDelete
              key={game.id}
              deleteLabel={`Delete game from ${describeDate(game.date)}`}
              disabled={saving.isSaving}
              onPress={() => onOpen(game)}
              // Not asked again, since it takes a swipe and a tap and can be undone. One
              // that clears later matches is deleted from its own page, which lists them.
              onDelete={
                game.laterMatches.length > 0
                  ? undefined
                  : () => saving.save(() => session.deleteGame(game.id))
              }
            >
              <GameSummary game={game} />
            </SwipeToDelete>
          ))}
        </View>
      </ScrollView>
      <SavingProblem saving={saving} failure="The game wasn’t deleted." />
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
