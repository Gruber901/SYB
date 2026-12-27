import { useState } from 'react';
import { Text, View } from 'react-native';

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
import { ButtonWithWarning } from './ButtonWithWarning';
import { DateFoldout } from './DateFoldout';
import { describeClearing, describeDeletingResult } from './describeClearing';
import { nameMatch } from './matchNames';
import { Missing } from './Missing';
import { Page, type PageLink, PageScroll } from './Page';
import { readPoints, readScore } from './points';
import { SavingProblem } from './SavingProblem';
import { ScoreFields } from './ScoreFields';
import { shared } from './style';
import { TeamChoice } from './TeamChoice';
import { useSaving } from './useSaving';
import { Warning } from './Warning';

type MatchScreenProps = {
  session: GroupSession;
  bracket: BracketView;
  position: MatchPosition;
  match: BracketMatchView;
  teams: Sides<BracketTeamView>;
  onSaved: () => void;
  onDeleted: () => void;
  back: PageLink;
};

/** Records a match between teams with a score, or corrects one that was played. */
export function MatchScreen(props: MatchScreenProps) {
  const { session, bracket, position, match, teams, onSaved, onDeleted, back } = props;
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
  const [isAsking, setIsAsking] = useState(false);
  const saving = useSaving();

  const hasPoints = points.a !== '' || points.b !== '';
  const score = readScore(points);
  const scoreResult = score && resultOfScore(score);
  const isLevel = scoreResult === 'tie';
  // A score that isn't level decides by itself.
  const winner = scoreResult && scoreResult !== 'tie' ? scoreResult : tapped;
  const laterMatches = game?.laterMatches ?? [];

  const isResultChanged =
    winner !== opened.winner ||
    points.a !== opened.points.a ||
    points.b !== opened.points.b;
  const isDateChanged = date !== opened.date;
  // What the warning lists, since nothing else may be cleared.
  const matchesToClear = isResultChanged && winner !== game?.result ? laterMatches : [];
  const needsWarning = winner !== undefined && matchesToClear.length > 0;
  const missing = describeMissing();

  function describeMissing(): string | undefined {
    // Saving here would undo that unseen. While saving, the change is this phone's.
    if (!saving.isSaving && game?.id !== opened.gameId) {
      const action = game ? 'recorded' : 'deleted';
      return `The result was just ${action} on another phone. Go back to see it.`;
    }
    if (hasPoints && !score) return 'Enter both scores, or neither';
    if (!winner) return isLevel ? 'The score is level. Tap who won' : 'Tap who won to save';
    if (date === '') return 'Choose the date to save';
    if (game && !isResultChanged && !isDateChanged) return 'Nothing has changed yet';
    return undefined;
  }

  async function save() {
    if (!winner) return;
    const isSaved = await saving.save(() =>
      // Only what was changed here, so that the rest stays as another phone left it.
      game && !isResultChanged
        ? session.editGame(game.id, { date })
        : session.recordMatch(
            bracket.id,
            position,
            { winner, score, date: game && !isDateChanged ? undefined : date },
            matchesToClear,
          ),
    );
    if (isSaved) onSaved();
  }

  async function deleteResult({ id }: GameView) {
    if (await saving.save(() => session.deleteGame(id, laterMatches))) onDeleted();
  }

  const winnerChoice = (side: SideKey) => (
    <TeamChoice
      name={teams[side].name}
      players={teams[side].players.map(({ name }) => name)}
      isChosen={winner === side}
      disabled={hasPoints && !isLevel}
      onPress={() => setTapped(side)}
    />
  );

  return (
    <Page
      back={back}
      main={
        missing !== undefined ? (
          <Missing text={missing} />
        ) : isAsking && needsWarning ? (
          <Warning
            warning={describeClearing(
              bracket,
              `${teams[winner].name} will go on instead, so these results will be cleared:`,
              matchesToClear,
            )}
            confirmLabel="Yes, change who won"
            canConfirm={!saving.isSaving}
            canCancel={!saving.isSaving}
            onConfirm={save}
            onCancel={() => setIsAsking(false)}
          />
        ) : (
          <Button
            label={saving.isSaving ? 'Saving…' : 'Save game'}
            disabled={saving.isSaving}
            onPress={needsWarning ? () => setIsAsking(true) : save}
          />
        )
      }
    >
      <PageScroll title="Who won?">
        <Text style={shared.body}>
          {bracket.name}, {nameMatch(position, bracket.rounds.length)}
        </Text>
        {game?.lastChangedBy && (
          <Text style={shared.small}>
            Last changed by {game.lastChangedBy.isYou ? 'you' : game.lastChangedBy.name}
          </Text>
        )}
        <View style={shared.grid}>
          {winnerChoice('a')}
          {winnerChoice('b')}
        </View>
        <ScoreFields
          names={{ a: teams.a.name, b: teams.b.name }}
          points={points}
          isDeciding={hasPoints && !isLevel}
          onChange={(side, digits) => setPoints({ ...points, [side]: digits })}
        />
        <DateFoldout date={date} onChange={setDate} />
        {game && (
          <ButtonWithWarning
            label="Delete result"
            warning={describeDeletingResult(bracket, laterMatches)}
            confirmLabel="Yes, delete"
            disabled={saving.isSaving}
            onConfirm={() => deleteResult(game)}
          />
        )}
      </PageScroll>
      <SavingProblem saving={saving} failure="The result wasn’t saved." />
    </Page>
  );
}

function readWinner(game: GameView | undefined): SideKey | undefined {
  return game && game.result !== 'tie' ? game.result : undefined;
}
