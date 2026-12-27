import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  type BracketMatchView,
  type BracketTeamView,
  type BracketView,
  type GroupSession,
  type MatchPosition,
  type MatchupView,
  previousPosition,
  type SideKey,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonWithWarning } from './ButtonWithWarning';
import { describeDate } from './calendarDate';
import { Choice } from './Choice';
import { count } from './count';
import { nameMatch, nameRound } from './matchNames';
import { MatchupSides } from './MatchupSides';
import { Page, type PageLink, PageScroll } from './Page';
import { SavingProblem } from './SavingProblem';
import { colors, shared, targets } from './style';
import { useSaving } from './useSaving';

type BracketScreenProps = {
  session: GroupSession;
  bracket: BracketView;
  /** The match whose round to show first. Unless given, the round being played. */
  start?: MatchPosition;
  /** Whether to say that a match was just saved from its page. */
  isGameSaved: boolean;
  /** Called when something else is done here, so that this isn't said any more. */
  onHideSaved: () => void;
  /** Opens a match to give it a score or correct it, or in a bowl to record its drives. */
  onOpenMatch: (position: MatchPosition) => void;
  /** Opens a match in a bowl to pick its sides. */
  onPickSides: (position: MatchPosition) => void;
  /** Opens the list of who can leave a bowl. */
  onLeave: () => void;
  /** Shows the whole bracket instead. */
  onShowFull: () => void;
  /** Called once the bracket is deleted. */
  onDeleted: () => void;
  back: PageLink;
};

/**
 * Shows a bracket one round at a time, with the matchup being played first. Tapping a
 * team records that it won its match. In a bowl, the drives of a matchup decide that.
 * While the order is being changed, tapping two teams in the first round swaps them.
 */
export function BracketScreen(props: BracketScreenProps) {
  const { session, bracket, start, isGameSaved, onHideSaved } = props;
  const { onOpenMatch, onPickSides } = props;
  const { onLeave, onShowFull, onDeleted, back } = props;
  const { isBowl, rounds, playing, teams, champion, finishedOn, canReorder } = bracket;
  const [round, setRound] = useState(
    () => start?.round ?? playing?.round ?? findCurrentRound(rounds),
  );
  const [isReordering, setIsReordering] = useState(false);
  const [movingId, setMovingId] = useState<string>();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const saving = useSaving();
  const deleting = useSaving();
  const teamWord = isBowl ? 'quarterback' : 'team';
  const moving = teams.find(({ id }) => id === movingId);
  /** The slot of the matchup being played, if it is in this round. */
  const playingSlot = playing?.round === round ? playing.slot : undefined;
  const playingMatchup =
    playingSlot === undefined ? undefined : rounds[round][playingSlot].matchup;
  const matches = rounds[round]
    .map((match, slot) => ({ match, slot }))
    .sort((one, other) => Number(other.slot === playingSlot) - Number(one.slot === playingSlot));

  function startReordering() {
    setRound(0);
    setIsMoreOpen(false);
    setIsReordering(true);
  }

  function stopReordering() {
    setMovingId(undefined);
    setIsReordering(false);
  }

  async function move(team: BracketTeamView) {
    if (!moving) return setMovingId(team.id);
    if (team.id !== moving.id) {
      const isSwapped = await saving.save(() =>
        session.swapBracketTeams(bracket.id, moving.id, team.id),
      );
      if (!isSwapped) return;
    }
    setMovingId(undefined);
  }

  function redraw() {
    setMovingId(undefined);
    saving.save(() => session.redrawBracket(bracket.id));
  }

  async function deleteBracket() {
    if (await deleting.save(() => session.deleteBracket(bracket.id))) onDeleted();
  }

  function showRound(index: number) {
    onHideSaved();
    setRound(index);
  }

  /** The match shows its result at once, so nothing else says that it was saved. */
  function recordWinner(position: MatchPosition, winner: SideKey) {
    onHideSaved();
    saving.save(() => session.recordMatch(bracket.id, position, { winner }));
  }

  function describeDeleting(): string {
    const { gameCount } = bracket;
    const effect =
      gameCount === 0
        ? 'It has no games yet.'
        : `${count(gameCount, 'game')} will be deleted with it, and stop counting for everyone.`;
    return `Delete this bracket? ${effect} You can restore it from “Recently deleted” in History.`;
  }

  function describeStep(): string | undefined {
    if (isReordering) {
      if (!canReorder) return 'A result was recorded, so the order can’t change any more.';
      return moving
        ? `Now tap the ${teamWord} to swap with ${moving.name}.`
        : `To swap two ${teamWord}s, tap one and then the other.`;
    }
    if (isGameSaved) return '✓ Game saved';
    if (rounds[round].some(isPlayable)) return 'Tap the team that won.';
    return !playingMatchup && rounds[round].some(needsSides)
      ? 'Pick the sides of a matchup to play it.'
      : undefined;
  }

  function side(match: BracketMatchView, position: MatchPosition, key: SideKey) {
    const { sides, isBye, matchup } = match;
    const team = sides[key];
    if (!team) {
      const earlier = nameMatch(previousPosition(position, key), rounds.length);
      return (
        <View style={[styles.side, styles.waiting]}>
          <Text style={[shared.body, styles.centered]}>
            {isBye ? 'Bye' : `Winner of ${earlier}`}
          </Text>
        </View>
      );
    }
    const isMoving = isReordering && team.id === moving?.id;
    const detail = (text: string) => (
      <Text
        style={[
          shared.small,
          styles.centered,
          position.slot === playingSlot && styles.onColor,
          isMoving && styles.chosenText,
        ]}
      >
        {text}
      </Text>
    );
    const contents = (
      <>
        <Text style={[shared.heading, styles.centered, isMoving && styles.chosenText]}>
          {isMoving && '✓ '}
          {team.name}
        </Text>
        {!isBowl && detail(team.players.map(({ name }) => name).join(', '))}
        {!isReordering && matchup && matchup.drives.length > 0 && (
          <>
            <Text style={shared.number}>{matchup.touchdowns[key]}</Text>
            {detail(matchup.touchdowns[key] === 1 ? 'touchdown' : 'touchdowns')}
          </>
        )}
        {!isReordering && matchup?.captain === key && detail('Captain')}
        {team.hasLeft && detail('Left the bowl')}
      </>
    );
    const canTap = isReordering ? canReorder : isPlayable(match);
    if (!canTap) return <View style={styles.side}>{contents}</View>;
    return (
      <Pressable
        role="button"
        aria-pressed={isReordering ? isMoving : undefined}
        aria-label={isReordering ? undefined : `${team.name} won`}
        disabled={saving.isSaving}
        onPress={() => (isReordering ? move(team) : recordWinner(position, key))}
        style={[styles.side, styles.tappable, isMoving && styles.chosen]}
      >
        {contents}
      </Pressable>
    );
  }

  const step = describeStep();
  return (
    <Page
      back={back}
      main={
        isReordering ? (
          <Button label="Done" onPress={stopReordering} />
        ) : (
          playing &&
          playingMatchup && (
            <Button
              label={nameNextStep(playingMatchup)}
              accessibleLabel={`${nameNextStep(playingMatchup)}: ${nameMatch(playing, rounds.length)}`}
              disabled={saving.isSaving || deleting.isSaving}
              onPress={() => onOpenMatch(playing)}
            />
          )
        )
      }
    >
      {/* Back to the top when the order starts or stops being changed. */}
      <PageScroll key={String(isReordering)}>
        <View style={shared.titleRow}>
          <Text role="heading" style={[shared.title, shared.besideButton]}>
            {bracket.name}
          </Text>
          {!isReordering && <Button label="Full bracket" look="plain" onPress={onShowFull} />}
        </View>
        {!isReordering && (
          <View role="group" aria-label="Rounds" style={styles.rounds}>
            {rounds.map((_, index) => (
              <View key={index} style={styles.round}>
                <Choice
                  label={nameRound(index, rounds.length)}
                  isChosen={index === round}
                  isCompact
                  onPress={() => showRound(index)}
                />
              </View>
            ))}
          </View>
        )}
        {champion && (
          <View role="status" style={styles.champion}>
            <Text style={shared.heading}>Champion: {champion.name}</Text>
            {!isBowl && (
              <Text style={shared.body}>
                {champion.players.map(({ name }) => name).join(', ')}
              </Text>
            )}
            <Text style={shared.body}>
              Won on {describeDate(finishedOn!)}
            </Text>
          </View>
        )}
        {step && (
          <Text role="status" style={shared.body}>
            {step}
          </Text>
        )}
        {matches.map(({ match, slot }) => {
          const position = { round, slot };
          const name = nameMatch(position, rounds.length);
          if (!isReordering && (match.isBye || isDecided(match))) {
            return (
              <FinishedMatch
                key={slot}
                match={match}
                name={name}
                disabled={saving.isSaving}
                onOpen={() => onOpenMatch(position)}
              />
            );
          }
          const isPlaying = slot === playingSlot;
          return (
            <View key={slot} style={[styles.match, isPlaying && styles.playing]}>
              {isPlaying && <Text style={shared.heading}>Playing now</Text>}
              <Text style={[shared.small, isPlaying && styles.onColor]}>{name}</Text>
              <View style={styles.sides}>
                {side(match, position, 'a')}
                <Text style={shared.heading}>VS</Text>
                {side(match, position, 'b')}
              </View>
              {!isReordering && match.matchup && (
                <Matchup
                  matchup={match.matchup}
                  name={name}
                  quarterbacks={match.sides}
                  isPlaying={isPlaying}
                  disabled={saving.isSaving}
                  onPick={() => onPickSides(position)}
                  onOpen={() => onOpenMatch(position)}
                />
              )}
              {!isReordering && isPlayable(match) && (
                <Button
                  label="Add a score"
                  accessibleLabel={`Add a score: ${name}`}
                  look="plain"
                  disabled={saving.isSaving}
                  onPress={() => onOpenMatch(position)}
                />
              )}
            </View>
          );
        })}
        {!isReordering && (
          <Button
            label={isMoreOpen ? 'Less' : 'More'}
            look="plain"
            onPress={() => setIsMoreOpen(!isMoreOpen)}
          />
        )}
        {!isReordering && isMoreOpen && (
          <View ref={scrollIntoView} style={styles.more}>
            {canReorder && (
              <Button label="Change order" look="plain" onPress={startReordering} />
            )}
            {isBowl && !champion && (
              <Button
                label="Someone has to leave"
                look="plain"
                disabled={saving.isSaving || deleting.isSaving}
                onPress={onLeave}
              />
            )}
            <ButtonWithWarning
              label="Delete bracket"
              warning={describeDeleting()}
              confirmLabel="Yes, delete"
              disabled={saving.isSaving || deleting.isSaving}
              onConfirm={deleteBracket}
            />
          </View>
        )}
      </PageScroll>
      <SavingProblem saving={deleting} failure="The bracket wasn’t deleted." />
      <SavingProblem
        saving={saving}
        failure={isReordering ? 'The order wasn’t changed.' : 'The result wasn’t saved.'}
      />
      {isReordering && (
        <Button
          label={saving.isSaving ? 'Saving…' : 'Redraw'}
          look="plain"
          disabled={saving.isSaving || !canReorder}
          onPress={redraw}
        />
      )}
    </Page>
  );
}

type FinishedMatchProps = {
  match: BracketMatchView;
  /** Such as "Semifinal 2". */
  name: string;
  disabled: boolean;
  onOpen: () => void;
};

/** A match that needs nothing more, on a line that opens it. A bye has nothing to open. */
function FinishedMatch({ match, name, disabled, onOpen }: FinishedMatchProps) {
  const { sides, isBye, game, forfeitWinner, matchup } = match;
  const winner = forfeitWinner ?? game?.result;
  // Nothing was played if a quarterback left before the first drive.
  const canOpen = game !== undefined || matchup !== undefined;
  const side = (key: SideKey) => (
    <Text style={winner === key && styles.winner}>
      {winner === key && '✓ '}
      {sides[key]?.name}
      {game?.score && ` ${game.score[key]}`}
      {forfeitWinner && winner !== key && ' (left)'}
    </Text>
  );
  const contents = (
    <>
      <View style={styles.finishedText}>
        <Text style={shared.small}>{name}</Text>
        {isBye ? (
          <Text style={shared.body}>{sides.a?.name} goes straight to the next round</Text>
        ) : (
          <Text style={shared.body}>
            {side('a')} VS {side('b')}
          </Text>
        )}
      </View>
      {canOpen && (
        <Text aria-hidden style={shared.heading}>
          ›
        </Text>
      )}
    </>
  );
  if (!canOpen) return <View style={styles.finished}>{contents}</View>;
  return (
    <Pressable role="button" disabled={disabled} onPress={onOpen} style={styles.finished}>
      {contents}
    </Pressable>
  );
}

type MatchupProps = {
  matchup: MatchupView;
  quarterbacks: BracketMatchView['sides'];
  /** The match's name, read aloud with the buttons. */
  name: string;
  /** Whether it is the one being played. Its next step is then the page's main button. */
  isPlaying: boolean;
  disabled: boolean;
  onPick: () => void;
  onOpen: () => void;
};

/** Who is on offense and defense in an unfinished match of a bowl, and what comes next. */
function Matchup(props: MatchupProps) {
  const { matchup, quarterbacks, name, isPlaying, disabled, onPick, onOpen } = props;
  const { sides, canPickSides, next } = matchup;
  const button = (label: string, onPress: () => void) => (
    <Button
      label={label}
      accessibleLabel={`${label}: ${name}`}
      look="plain"
      disabled={disabled}
      onPress={onPress}
    />
  );
  return (
    <>
      {sides && (
        <View>
          <MatchupSides matchup={matchup} isOver={false} />
          {next && (
            <Text style={shared.body}>
              {next.overtimeRound === undefined ? 'Next drive' : 'Overtime, next try'}:{' '}
              {quarterbacks[next.side]?.name}
            </Text>
          )}
        </View>
      )}
      {sides && !isPlaying && button(nameNextStep(matchup), onOpen)}
      {canPickSides && button(sides ? 'Change sides' : 'Pick sides', onPick)}
    </>
  );
}

/** What to do next in a matchup with sides, such as "Record drive 3". */
function nameNextStep({ next }: MatchupView): string {
  // The drives decide it, but phones that disagreed left it without a result.
  if (!next) return 'End matchup';
  return next.overtimeRound === undefined
    ? `Record drive ${next.order + 1}`
    : 'Record overtime try';
}

/** Shows what just appeared below the part of the page in view. */
function scrollIntoView(view: unknown) {
  // In a browser it is an element.
  (view as HTMLElement | null)?.scrollIntoView({ block: 'nearest' });
}

/** Whether tapping a team can say that it won, which it can't in a bowl. */
function isPlayable(match: BracketMatchView): boolean {
  const { sides, matchup } = match;
  return sides.a !== undefined && sides.b !== undefined && !isDecided(match) && !matchup;
}

/** Whether a match has a result, or was forfeited. */
function isDecided({ game, forfeitWinner }: BracketMatchView): boolean {
  return game !== undefined || forfeitWinner !== undefined;
}

/** Whether it is a match in a bowl that is ready for its sides to be picked. */
function needsSides({ matchup }: BracketMatchView): boolean {
  return matchup !== undefined && !matchup.sides;
}

/** The first round with a match left to play, or the final once all are played. */
function findCurrentRound(rounds: BracketMatchView[][]): number {
  const current = rounds.findIndex((matches) =>
    matches.some((match) => !match.isBye && !isDecided(match)),
  );
  return current === -1 ? rounds.length - 1 : current;
}

const styles = StyleSheet.create({
  // Wraps with enlarged text.
  rounds: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  round: { flexGrow: 1 },
  match: {
    padding: 12,
    gap: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
  },
  playing: { borderWidth: 3, borderColor: colors.text, backgroundColor: colors.current },
  onColor: { color: colors.text },
  sides: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  side: {
    flex: 1,
    // From the top, so that names and numbers line up.
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  waiting: { justifyContent: 'center' },
  tappable: {
    minHeight: targets.playing,
    justifyContent: 'center',
    padding: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
  },
  centered: { maxWidth: '100%', textAlign: 'center' },
  chosen: { backgroundColor: colors.action },
  chosenText: { color: colors.actionText },
  finished: {
    minHeight: targets.playing,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  finishedText: { flex: 1 },
  winner: { fontWeight: '700' },
  more: { gap: 14 },
  champion: { padding: 12, borderRadius: 12, backgroundColor: colors.champion },
});
