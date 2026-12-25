import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  bothSides,
  type GameChanges,
  type GameResult,
  type GameView,
  type GroupSession,
  type GroupView,
  resultOfScore,
  type Score,
  type SideKey,
  type Sides,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { Choice } from './Choice';
import { DateField } from './DateField';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { useSaving } from './useSaving';

type GameScreenProps = {
  session: GroupSession;
  group: GroupView;
  /** The saved game to edit, or nothing to record a new one. */
  game?: GameView;
  onSaved: () => void;
  onBack: () => void;
};

/** Records a game, or edits one that is saved. */
export function GameScreen({ session, group, game, onSaved, onBack }: GameScreenProps) {
  // What was there on opening. Only what differs from it is saved, so that
  // changes made meanwhile on another phone aren't undone.
  const [opened] = useState(() => readGame(game, session.today()));
  const [date, setDate] = useState(opened.date);
  const [sideOf, setSideOf] = useState(opened.sideOf);
  const [winner, setWinner] = useState(opened.winner);
  const [points, setPoints] = useState(opened.points);
  const saving = useSaving();

  // Players who aren't active are listed only if they are in the game, or were
  // picked here before another phone hid them.
  const inactive = [...group.hiddenPlayers, ...(game ? bothSides(game.sides) : [])];
  const selectable = [...group.players];
  for (const player of inactive) {
    const isListed = selectable.some(({ id }) => id === player.id);
    if (player.id in sideOf && !isListed) selectable.push(player);
  }
  const idsOn = (side: SideKey) =>
    selectable.filter(({ id }) => sideOf[id] === side).map(({ id }) => id);
  const sides = { a: idsOn('a'), b: idsOn('b') };

  const hasPoints = points.a !== '' || points.b !== '';
  const score = readScore(points);
  const result = hasPoints ? score && resultOfScore(score) : winner;
  const outcome = hasPoints ? score : winner;

  const missing = describeMissing();
  const changes = listChanges();
  const canSave =
    !saving.isSaving && missing === undefined && Object.keys(changes).length > 0;

  function describeMissing(): string | undefined {
    if (sides.a.length === 0 || sides.b.length === 0) {
      return 'Pick at least one player for each side.';
    }
    if (hasPoints && !score) return 'Enter both scores, or neither.';
    if (!outcome) return 'Tap who won, or “Tie”.';
    if (date === '') return 'Choose the date.';
    return undefined;
  }

  function listChanges(): GameChanges {
    const areSidesChanged = selectable.some(({ id }) => sideOf[id] !== opened.sideOf[id]);
    const isOutcomeChanged =
      winner !== opened.winner || points.a !== opened.points.a || points.b !== opened.points.b;
    const newDate = date === opened.date ? {} : { date };
    if (!outcome || !(areSidesChanged || isOutcomeChanged)) return newDate;
    return { ...newDate, sides, outcome };
  }

  function toggle(playerId: string, side: SideKey) {
    setSideOf((all) => ({ ...all, [playerId]: all[playerId] === side ? undefined : side }));
  }

  function enterPoints(side: SideKey, text: string) {
    const entered = { ...points, [side]: text.replace(/\D/g, '') };
    setPoints(entered);
    // So that clearing the score leaves the winner it last gave.
    const enteredScore = readScore(entered);
    if (enteredScore) setWinner(resultOfScore(enteredScore));
  }

  async function save() {
    if (!outcome) return;
    const isSaved = await saving.save(() =>
      game
        ? session.editGame(game.id, changes)
        : session.recordGame({ date, sides, outcome }),
    );
    if (isSaved) onSaved();
  }

  const winnerChoice = (value: GameResult, label: string) => (
    <View style={styles.third}>
      <Choice
        label={label}
        isChosen={result === value}
        // A score decides by itself.
        disabled={hasPoints}
        onPress={() => setWinner(value)}
      />
    </View>
  );
  const pointsField = (side: SideKey, label: string) => (
    <View style={styles.third}>
      <Text style={shared.body}>{label}</Text>
      <TextInput
        aria-label={`${label} score`}
        style={shared.input}
        inputMode="numeric"
        maxLength={4}
        autoComplete="off"
        value={points[side]}
        onChangeText={(text) => enterPoints(side, text)}
      />
    </View>
  );

  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={shared.title}>
          {game ? 'Edit game' : 'New game'}
        </Text>
        {opened.lastChangedBy && (
          <Text style={shared.body}>
            Last changed by {opened.lastChangedBy.isYou ? 'you' : opened.lastChangedBy.name}
          </Text>
        )}
        <View style={styles.list}>
          <Text style={shared.heading}>Who played?</Text>
          {selectable.map(({ id, name }) => (
            <View key={id} style={styles.row}>
              <View style={styles.pick}>
                <Choice
                  label="A"
                  accessibleLabel={`${name} on side A`}
                  isChosen={sideOf[id] === 'a'}
                  onPress={() => toggle(id, 'a')}
                />
              </View>
              <Text style={[shared.body, styles.name]}>{name}</Text>
              <View style={styles.pick}>
                <Choice
                  label="B"
                  accessibleLabel={`${name} on side B`}
                  isChosen={sideOf[id] === 'b'}
                  onPress={() => toggle(id, 'b')}
                />
              </View>
            </View>
          ))}
        </View>
        <View style={styles.list}>
          <Text style={shared.heading}>Score (optional)</Text>
          <View style={styles.row}>
            {pointsField('a', 'Side A')}
            {pointsField('b', 'Side B')}
          </View>
        </View>
        <DateField label="Date" value={date} onChange={setDate} />
      </ScrollView>
      <View style={styles.list}>
        <Text style={shared.heading}>
          {hasPoints ? 'Who won? Set by the score' : 'Who won?'}
        </Text>
        <View style={styles.row}>
          {winnerChoice('a', 'Side A')}
          {winnerChoice('tie', 'Tie')}
          {winnerChoice('b', 'Side B')}
        </View>
      </View>
      <Text role="status" style={[shared.body, styles.missing]}>
        {missing}
      </Text>
      <SavingProblem saving={saving} failure="The game wasn’t saved." />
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

/** What the form shows for a saved game, or for a new one played today. */
function readGame(game: GameView | undefined, today: string) {
  const sideOf: Record<string, SideKey | undefined> = {};
  game?.sides.a.forEach(({ id }) => (sideOf[id] = 'a'));
  game?.sides.b.forEach(({ id }) => (sideOf[id] = 'b'));
  return {
    lastChangedBy: game?.lastChangedBy,
    date: game?.date ?? today,
    sideOf,
    /** What was tapped or last followed from a score. A score is used in its place. */
    winner: game?.result,
    points: { a: `${game?.score?.a ?? ''}`, b: `${game?.score?.b ?? ''}` },
  };
}

/** Returns nothing unless both sides have points. */
function readScore({ a, b }: Sides<string>): Score | undefined {
  return a === '' || b === '' ? undefined : { a: Number(a), b: Number(b) };
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pick: { width: 72 },
  third: { flex: 1 },
  // Keeps its line when empty, so that the buttons don't move as they are tapped.
  missing: { minHeight: shared.body.lineHeight },
  name: { flex: 1, textAlign: 'center', fontWeight: '700' },
});
