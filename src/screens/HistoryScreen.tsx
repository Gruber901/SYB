import { ScrollView, Text, View } from 'react-native';

import type { GameView, GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { describeDate } from './calendarDate';
import { GameSummary } from './GameSummary';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { SwipeToDelete } from './SwipeToDelete';
import { useSaving } from './useSaving';

type HistoryScreenProps = {
  session: GroupSession;
  /** Newest first. */
  games: GameView[];
  /** Whether there is anything to see in Recently deleted. */
  hasDeleted: boolean;
  onOpen: (gameId: string) => void;
  onOpenDeleted: () => void;
  onRecord: () => void;
  onBack: () => void;
};

/** Lists past games. Tapping one opens it for editing, and swiping it offers to delete it. */
export function HistoryScreen(props: HistoryScreenProps) {
  const { session, games, hasDeleted, onOpen, onOpenDeleted, onRecord, onBack } = props;
  const saving = useSaving();
  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          History
        </Text>
        {games.length === 0 && <Text style={shared.body}>No games yet.</Text>}
        <View>
          {games.map((game) => (
            <SwipeToDelete
              key={game.id}
              deleteLabel={`Delete game from ${describeDate(game.date)}`}
              disabled={saving.isSaving}
              onPress={() => onOpen(game.id)}
              // Not asked again, since it takes a swipe and a tap and can be undone.
              onDelete={() => saving.save(() => session.deleteGame(game.id))}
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
