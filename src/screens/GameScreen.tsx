import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  bothSides,
  type GameChanges,
  type GameView,
  type GroupSession,
  type GroupView,
  type PlayerView,
  resultOfScore,
  type SideKey,
  type Sides,
  type TeamView,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonWithWarning } from './ButtonWithWarning';
import { Choice } from './Choice';
import { count } from './count';
import { DateFoldout } from './DateFoldout';
import { Foldout } from './Foldout';
import { Missing } from './Missing';
import { Page, type PageLink, PageScroll } from './Page';
import { readPoints, readScore } from './points';
import { SavingProblem } from './SavingProblem';
import { ScoreFields } from './ScoreFields';
import { shared, teamColor } from './style';
import { TeamChoice } from './TeamChoice';
import { useSaving } from './useSaving';

type GameScreenProps = {
  session: GroupSession;
  group: GroupView;
  /** The saved game to edit, or nothing to record a new one. */
  game?: GameView;
  /** The current teams that played, to fill in the sides of a new game. */
  teams?: Sides<TeamView>;
  onSaved: () => void;
  onDeleted: () => void;
  back: PageLink;
};

/** Records a game, or edits one that is saved. */
export function GameScreen(props: GameScreenProps) {
  const { session, group, game, teams, onSaved, onDeleted, back } = props;
  // What was there on opening. Only what differs from it is saved, so that
  // changes made meanwhile on another phone aren't undone.
  const [opened] = useState(() => readGame(game, teams, session.today()));
  const [date, setDate] = useState(opened.date);
  const [sideOf, setSideOf] = useState(opened.sideOf);
  const [winner, setWinner] = useState(opened.winner);
  const [points, setPoints] = useState(opened.points);
  const [arePlayersOpen, setArePlayersOpen] = useState(!game && !teams);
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

  // A saved game doesn't keep the numbers its teams had.
  const numbers = opened.teamNumbers ?? { a: 1, b: 2 };
  const names = { a: `Team ${numbers.a}`, b: `Team ${numbers.b}` };

  const changes = listChanges();
  const missing = describeMissing();

  function describeMissing(): string | undefined {
    if (sides.a.length === 0 || sides.b.length === 0) {
      return 'Pick players for both teams';
    }
    if (hasPoints && !score) return 'Enter both scores, or neither';
    if (!outcome) return 'Tap who won to save';
    if (date === '') return 'Choose the date to save';
    if (Object.keys(changes).length === 0) return 'Nothing has changed yet';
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

  function enterPoints(side: SideKey, digits: string) {
    const entered = { ...points, [side]: digits };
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

  async function deleteGame({ id }: GameView) {
    if (await saving.save(() => session.deleteGame(id))) onDeleted();
  }

  /** Only counts them above the open list, which would otherwise move with every tap. */
  function describePlayers(side: SideKey): string[] {
    if (sides[side].length === 0) return [];
    if (arePlayersOpen) return [count(sides[side].length, 'player')];
    return selectable.filter(({ id }) => sideOf[id] === side).map(({ name }) => name);
  }

  const winnerChoice = (side: SideKey) => (
    <TeamChoice
      name={names[side]}
      players={describePlayers(side)}
      color={teamColor(numbers[side])}
      isChosen={result === side}
      // A score decides by itself.
      disabled={hasPoints}
      onPress={() => setWinner(side)}
    />
  );
  const sideChoice = ({ id, name }: PlayerView, side: SideKey) => (
    <View style={styles.pick}>
      <Choice
        label={names[side]}
        accessibleLabel={`${name} on ${names[side]}`}
        isCompact
        isChosen={sideOf[id] === side}
        onPress={() => toggle(id, side)}
      />
    </View>
  );

  return (
    <Page
      back={back}
      main={
        missing !== undefined ? (
          <Missing text={missing} />
        ) : (
          <Button
            label={saving.isSaving ? 'Saving…' : 'Save game'}
            disabled={saving.isSaving}
            onPress={save}
          />
        )
      }
    >
      <PageScroll title="Who won?">
        {opened.lastChangedBy && (
          <Text style={shared.small}>
            Last changed by {opened.lastChangedBy.isYou ? 'you' : opened.lastChangedBy.name}
          </Text>
        )}
        <View style={shared.grid}>
          {winnerChoice('a')}
          {winnerChoice('b')}
        </View>
        <Choice
          label={result === 'tie' ? '✓ Tie' : 'Tie'}
          isChosen={result === 'tie'}
          disabled={hasPoints}
          onPress={() => setWinner('tie')}
        />
        <ScoreFields
          names={names}
          points={points}
          isDeciding={hasPoints}
          onChange={enterPoints}
        />
        <View>
          <DateFoldout date={date} onChange={setDate} />
          <Foldout
            label="Players"
            value={`${sides.a.length} on ${sides.b.length}`}
            isOpen={arePlayersOpen}
            onToggle={() => setArePlayersOpen(!arePlayersOpen)}
          >
            {selectable.map((player) => (
              <View key={player.id} style={styles.row}>
                {sideChoice(player, 'a')}
                <Text style={[shared.body, styles.name]}>{player.name}</Text>
                {sideChoice(player, 'b')}
              </View>
            ))}
          </Foldout>
        </View>
        {game && (
          <ButtonWithWarning
            label="Delete game"
            warning="Delete this game? It stops counting for everyone. You can restore it from “Recently deleted” in History."
            confirmLabel="Yes, delete"
            disabled={saving.isSaving}
            onConfirm={() => deleteGame(game)}
          />
        )}
      </PageScroll>
      <SavingProblem
        saving={saving}
        failure={game ? 'The change wasn’t saved.' : 'The game wasn’t saved.'}
      />
    </Page>
  );
}

/** What the form shows for a saved game, or for a new one played today. */
function readGame(
  game: GameView | undefined,
  teams: Sides<TeamView> | undefined,
  today: string,
) {
  const sides = game?.sides ?? (teams && { a: teams.a.players, b: teams.b.players });
  const sideOf: Record<string, SideKey | undefined> = {};
  sides?.a.forEach(({ id }) => (sideOf[id] = 'a'));
  sides?.b.forEach(({ id }) => (sideOf[id] = 'b'));
  return {
    lastChangedBy: game?.lastChangedBy,
    teamNumbers: teams && { a: teams.a.number, b: teams.b.number },
    date: game?.date ?? today,
    sideOf,
    /** What was tapped or last followed from a score. A score is used in its place. */
    winner: game?.result,
    points: readPoints(game?.score),
  };
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pick: { width: 80 },
  name: { flex: 1, textAlign: 'center', fontWeight: '700' },
});
