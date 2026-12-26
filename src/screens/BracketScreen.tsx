import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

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
import { ButtonPair } from './ButtonPair';
import { ButtonWithWarning } from './ButtonWithWarning';
import { describeDate } from './calendarDate';
import { count } from './count';
import { nameMatch, nameRound } from './matchNames';
import { MatchupSides } from './MatchupSides';
import { SavingProblem } from './SavingProblem';
import { Stepper } from './Stepper';
import { colors, shared } from './style';
import { useSaving } from './useSaving';

type BracketScreenProps = {
  session: GroupSession;
  bracket: BracketView;
  /** The round to show first. Unless given, the one being played. */
  startRound?: number;
  /** Opens a match to give it a score or correct it, or in a bowl to record its drives. */
  onOpenMatch: (position: MatchPosition) => void;
  /** Opens a match in a bowl to pick its sides. */
  onPickSides: (position: MatchPosition) => void;
  /** Opens the list of who can leave a bowl. */
  onLeave: () => void;
  /** Called once the bracket is deleted. */
  onDeleted: () => void;
  onBack: () => void;
};

/**
 * Shows a bracket one round at a time. Tapping a team records that it won its match. In
 * a bowl, the drives of a matchup decide that.
 * While the order is being changed, tapping two teams in the first round swaps them.
 */
export function BracketScreen(props: BracketScreenProps) {
  const { session, bracket, startRound, onOpenMatch, onPickSides } = props;
  const { onLeave, onDeleted, onBack } = props;
  const { isBowl, rounds, teams, champion, finishedOn, canReorder, gameCount } = bracket;
  const [round, setRound] = useState(() => startRound ?? findCurrentRound(rounds));
  const [isReordering, setIsReordering] = useState(false);
  const [movingId, setMovingId] = useState<string>();
  const saving = useSaving();
  const deleting = useSaving();
  const teamWord = isBowl ? 'quarterback' : 'team';
  const moving = teams.find(({ id }) => id === movingId);

  function startReordering() {
    setRound(0);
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

  function describeDeleting(): string {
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
    if (rounds[round].some(isPlayable)) return 'Tap the team that won.';
    return rounds[round].some(needsSides)
      ? 'Pick the sides of a matchup to play it.'
      : undefined;
  }

  function side(match: BracketMatchView, position: MatchPosition, key: SideKey) {
    const { sides, isBye, game, forfeitWinner } = match;
    const team = sides[key];
    if (!team) {
      const earlier = nameMatch(previousPosition(position, key), rounds.length);
      return (
        <View style={styles.side}>
          <Text style={shared.body}>
            {isBye ? 'Bye: goes straight to the next round' : `Winner of ${earlier}`}
          </Text>
        </View>
      );
    }
    const isMoving = isReordering && team.id === moving?.id;
    const hasWon = game?.result === key;
    const contents = (
      <>
        <View style={styles.team}>
          <Text style={[shared.heading, isMoving && styles.chosenText]}>
            {isMoving && '✓ '}
            {team.name}
          </Text>
          {!isBowl && (
            <Text style={[shared.body, isMoving && styles.chosenText]}>
              {team.players.map(({ name }) => name).join(', ')}
            </Text>
          )}
          {!isReordering && match.matchup?.captain === key && (
            <Text style={shared.body}>Captain</Text>
          )}
          {team.hasLeft && (
            <Text style={[shared.body, isMoving && styles.chosenText]}>Left the bowl</Text>
          )}
        </View>
        {forfeitWinner === key && <Text style={shared.heading}>✓ Goes on</Text>}
        {game && (
          <Text style={hasWon ? shared.heading : shared.body}>
            {[hasWon ? '✓ Won' : '', game.score?.[key] ?? ''].join(' ').trim()}
          </Text>
        )}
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
        onPress={() =>
          isReordering
            ? move(team)
            : saving.save(() => session.recordMatch(bracket.id, position, { winner: key }))
        }
        style={[styles.side, isMoving && styles.chosen]}
      >
        {contents}
      </Pressable>
    );
  }

  const step = describeStep();
  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          {bracket.name}
        </Text>
        {champion && (
          <View role="status" style={styles.champion}>
            <Text style={[shared.heading, styles.chosenText]}>Champion: {champion.name}</Text>
            {!isBowl && (
              <Text style={[shared.body, styles.chosenText]}>
                {champion.players.map(({ name }) => name).join(', ')}
              </Text>
            )}
            <Text style={[shared.body, styles.chosenText]}>
              Won on {describeDate(finishedOn!)}
            </Text>
          </View>
        )}
        {step && (
          <Text role="status" style={shared.body}>
            {step}
          </Text>
        )}
        {rounds[round].map((match, slot) => {
          const position = { round, slot };
          const name = nameMatch(position, rounds.length);
          return (
            <View key={slot} style={styles.match}>
              <Text style={[shared.body, styles.matchName]}>{name}</Text>
              {side(match, position, 'a')}
              <View style={styles.divider} />
              {side(match, position, 'b')}
              {!isReordering && match.matchup && (
                <Matchup
                  matchup={match.matchup}
                  name={name}
                  quarterbacks={match.sides}
                  isOver={isDecided(match)}
                  disabled={saving.isSaving}
                  onPick={() => onPickSides(position)}
                  onOpen={() => onOpenMatch(position)}
                />
              )}
              {!isReordering && !isBowl && (match.game || isPlayable(match)) && (
                <View style={styles.action}>
                  <Button
                    label={match.game ? 'Change result' : 'Add a score'}
                    accessibleLabel={`${match.game ? 'Change result' : 'Add a score'}: ${name}`}
                    look="plain"
                    disabled={saving.isSaving}
                    onPress={() => onOpenMatch(position)}
                  />
                </View>
              )}
            </View>
          );
        })}
        {!isReordering && isBowl && !champion && (
          <Button
            label="Someone has to leave"
            look="plain"
            disabled={saving.isSaving || deleting.isSaving}
            onPress={onLeave}
          />
        )}
        {!isReordering && (
          <ButtonWithWarning
            label="Delete bracket"
            warning={describeDeleting()}
            confirmLabel="Yes, delete"
            disabled={saving.isSaving || deleting.isSaving}
            onConfirm={deleteBracket}
          />
        )}
      </ScrollView>
      <SavingProblem saving={deleting} failure="The bracket wasn’t deleted." />
      <SavingProblem
        saving={saving}
        failure={isReordering ? 'The order wasn’t changed.' : 'The result wasn’t saved.'}
      />
      {!isReordering && (
        <Stepper
          label={nameRound(round, rounds.length)}
          back={{
            symbol: '‹',
            accessibleLabel: 'Previous round',
            disabled: round === 0,
            onPress: () => setRound(round - 1),
          }}
          next={{
            symbol: '›',
            accessibleLabel: 'Next round',
            disabled: round === rounds.length - 1,
            onPress: () => setRound(round + 1),
          }}
        />
      )}
      {isReordering ? (
        <ButtonPair
          left={
            <Button
              label={saving.isSaving ? 'Saving…' : 'Redraw'}
              look="plain"
              disabled={saving.isSaving || !canReorder}
              onPress={redraw}
            />
          }
          right={<Button label="Done" onPress={stopReordering} />}
        />
      ) : canReorder ? (
        <ButtonPair
          left={<Button label="Back" look="plain" onPress={onBack} />}
          right={<Button label="Change order" look="plain" onPress={startReordering} />}
        />
      ) : (
        <Button label="Back" look="plain" onPress={onBack} />
      )}
    </View>
  );
}

type MatchupProps = {
  matchup: MatchupView;
  quarterbacks: BracketMatchView['sides'];
  /** The match's name, read aloud with the buttons. */
  name: string;
  isOver: boolean;
  disabled: boolean;
  onPick: () => void;
  onOpen: () => void;
};

/** Who is on offense and defense in a match of a bowl, and how far it is. */
function Matchup(props: MatchupProps) {
  const { matchup, quarterbacks, name, isOver, disabled, onPick, onOpen } = props;
  const { sides, canPickSides, drives, touchdowns, next } = matchup;
  const button = (label: string, look: 'main' | 'plain', onPress: () => void) => (
    <Button
      label={label}
      accessibleLabel={`${label}: ${name}`}
      look={look}
      disabled={disabled}
      onPress={onPress}
    />
  );
  return (
    <View style={styles.action}>
      <MatchupSides matchup={matchup} isOver={isOver} />
      {!isOver && drives.length > 0 && (
        <Text style={shared.body}>
          Touchdowns: {quarterbacks.a?.name} {touchdowns.a}, {quarterbacks.b?.name}{' '}
          {touchdowns.b}
        </Text>
      )}
      {next && (
        <Text style={shared.body}>
          {next.overtimeRound === undefined ? 'Next drive' : 'Overtime, next try'}:{' '}
          {quarterbacks[next.side]?.name}
        </Text>
      )}
      {next && button('Record drives', 'main', onOpen)}
      {!next && sides && button('See drives', 'plain', onOpen)}
      {canPickSides &&
        button(sides ? 'Change sides' : 'Pick sides', sides ? 'plain' : 'main', onPick)}
    </View>
  );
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
  match: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    // Keeps a chosen side inside the rounded corners.
    overflow: 'hidden',
  },
  matchName: { paddingHorizontal: 12, paddingTop: 8 },
  side: {
    minHeight: 64,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  team: { flexShrink: 1 },
  divider: { height: 1, backgroundColor: colors.border },
  action: { padding: 12, gap: 8, borderTopWidth: 1, borderColor: colors.border },
  chosen: { backgroundColor: colors.action },
  chosenText: { color: colors.actionText },
  champion: { padding: 12, borderRadius: 12, backgroundColor: colors.action },
});
