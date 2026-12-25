import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  type BracketMatchView,
  type BracketTeamView,
  type BracketView,
  type GameView,
  type GroupSession,
  type MatchPosition,
  resultOfScore,
  type SideKey,
  type Sides,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { ButtonWithWarning } from './ButtonWithWarning';
import { Choice } from './Choice';
import { DateField } from './DateField';
import { nameMatch } from './matchNames';
import { NumberInput } from './NumberInput';
import { readPoints, readScore } from './points';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type MatchScreenProps = {
  session: GroupSession;
  bracket: BracketView;
  position: MatchPosition;
  match: BracketMatchView;
  teams: Sides<BracketTeamView>;
  /** Called once the result is saved or deleted. */
  onDone: () => void;
  onBack: () => void;
};

/** Records a bracket match with a score, or corrects one that was played. */
export function MatchScreen(props: MatchScreenProps) {
  const { session, bracket, position, match, teams, onDone, onBack } = props;
  const { game } = match;
  // What was there on opening, to tell what was changed here.
  const [opened] = useState(() => ({
    gameId: game?.id,
    winner: readWinner(game),
    points: readPoints(game?.score),
    date: game?.date ?? session.today(),
  }));
  const [tapped, setTapped] = useState(opened.winner);
  const [points, setPoints] = useState(opened.points);
  const [date, setDate] = useState(opened.date);
  const saving = useSaving();

  const hasPoints = points.a !== '' || points.b !== '';
  const score = readScore(points);
  const scoreResult = score && resultOfScore(score);
  const isLevel = scoreResult === 'tie';
  // A score that isn't level decides by itself.
  const winner = scoreResult && scoreResult !== 'tie' ? scoreResult : tapped;
  const isSettled = game?.isSettled ?? false;

  const missing = describeMissing();
  const isResultChanged =
    winner !== opened.winner ||
    points.a !== opened.points.a ||
    points.b !== opened.points.b;
  const isDateChanged = date !== opened.date;
  const canSave =
    !saving.isSaving &&
    missing === undefined &&
    (isResultChanged || isDateChanged || game === undefined);

  function describeMissing(): string | undefined {
    // Saving here would undo that unseen. While saving, the change is this phone's.
    if (!saving.isSaving && game?.id !== opened.gameId) {
      const action = game ? 'recorded' : 'deleted';
      return `The result was just ${action} on another phone. Go back to see it.`;
    }
    if (hasPoints && !score) return 'Enter both scores, or neither.';
    if (!winner) return isLevel ? 'The score is level. Tap who won.' : 'Tap who won.';
    if (game && isSettled && winner !== game.result) {
      return 'The next match has been played, so who won this one can’t change.';
    }
    if (date === '') return 'Choose the date.';
    return undefined;
  }

  async function save() {
    if (!winner) return;
    const isSaved = await saving.save(() =>
      // Only what was changed here, so that the rest stays as another phone left it.
      game && !isResultChanged
        ? session.editGame(game.id, { date })
        : session.recordMatch(bracket.id, position, {
            winner,
            score,
            date: game && !isDateChanged ? undefined : date,
          }),
    );
    if (isSaved) onDone();
  }

  async function deleteResult({ id }: GameView) {
    if (await saving.save(() => session.deleteGame(id))) onDone();
  }

  const winnerChoice = (side: SideKey) => (
    <View style={styles.half}>
      <Choice
        label={teams[side].name}
        isChosen={winner === side}
        disabled={isSettled || (hasPoints && !isLevel)}
        onPress={() => setTapped(side)}
      />
    </View>
  );
  const pointsField = (side: SideKey) => (
    <View style={styles.half}>
      <Text style={shared.body}>{teams[side].name}</Text>
      <NumberInput
        accessibleLabel={`${teams[side].name} score`}
        value={points[side]}
        onChange={(digits) => setPoints({ ...points, [side]: digits })}
      />
    </View>
  );
  const listPlayers = ({ name, players }: BracketTeamView) => (
    <Text style={shared.body}>
      {name}: {players.map((player) => player.name).join(', ')}
    </Text>
  );

  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={shared.title}>
          {nameMatch(position, bracket.rounds.length)}
        </Text>
        <View>
          <Text style={shared.heading}>{bracket.name}</Text>
          {listPlayers(teams.a)}
          {listPlayers(teams.b)}
        </View>
        {game?.lastChangedBy && (
          <Text style={shared.body}>
            Last changed by {game.lastChangedBy.isYou ? 'you' : game.lastChangedBy.name}
          </Text>
        )}
        <View style={styles.list}>
          <Text style={shared.heading}>Score (optional)</Text>
          <View style={styles.row}>
            {pointsField('a')}
            {pointsField('b')}
          </View>
        </View>
        <DateField label="Date" value={date} onChange={setDate} />
        {game && !isSettled && (
          <ButtonWithWarning
            label="Delete result"
            warning="Delete this result? It stops counting for everyone, and the match can be played again."
            confirmLabel="Yes, delete"
            disabled={saving.isSaving}
            onConfirm={() => deleteResult(game)}
          />
        )}
      </ScrollView>
      <View style={styles.list}>
        <Text style={shared.heading}>
          {hasPoints && !isLevel ? 'Who won? Set by the score' : 'Who won?'}
        </Text>
        <View style={styles.row}>
          {winnerChoice('a')}
          {winnerChoice('b')}
        </View>
      </View>
      <Text role="status" style={[shared.body, styles.missing]}>
        {missing}
      </Text>
      <SavingProblem saving={saving} failure="The result wasn’t saved." />
      <ButtonPair
        left={<Button label="Back" look="plain" onPress={onBack} />}
        right={
          <Button
            label={saving.isSaving ? 'Saving…' : 'Save'}
            disabled={!canSave}
            onPress={save}
          />
        }
      />
    </View>
  );
}

function readWinner(game: GameView | undefined): SideKey | undefined {
  return game && game.result !== 'tie' ? game.result : undefined;
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  half: { flex: 1 },
  // Keeps its line when empty, so that the buttons don't move as they are tapped.
  missing: { minHeight: shared.body.lineHeight },
});
