import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  type BracketMatchView,
  type BracketTeamView,
  type BracketView,
  type GroupSession,
  type MatchPosition,
  previousPosition,
  type SideKey,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { ButtonWithWarning } from './ButtonWithWarning';
import { describeDate } from './calendarDate';
import { count } from './count';
import { nameMatch, nameRound } from './matchNames';
import { SavingProblem } from './SavingProblem';
import { Stepper } from './Stepper';
import { colors, shared } from './style';
import { useSaving } from './useSaving';

type BracketScreenProps = {
  session: GroupSession;
  bracket: BracketView;
  /** The round to show first. Unless given, the one being played. */
  startRound?: number;
  /** Opens a match to give it a score, or to correct it. */
  onOpenMatch: (position: MatchPosition) => void;
  /** Called once the bracket is deleted. */
  onDeleted: () => void;
  onBack: () => void;
};

/**
 * Shows a bracket one round at a time. Tapping a team records that it won its match.
 * While the order is being changed, tapping two teams in the first round swaps them.
 */
export function BracketScreen(props: BracketScreenProps) {
  const { session, bracket, startRound, onOpenMatch, onDeleted, onBack } = props;
  const { rounds, teams, champion, finishedOn, canReorder, gameCount } = bracket;
  const [round, setRound] = useState(() => startRound ?? findCurrentRound(rounds));
  const [isReordering, setIsReordering] = useState(false);
  const [movingId, setMovingId] = useState<string>();
  const saving = useSaving();
  const deleting = useSaving();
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
        ? `Now tap the team to swap with ${moving.name}.`
        : 'To swap two teams, tap one and then the other.';
    }
    const canPlay = rounds[round].some(isPlayable);
    return canPlay ? 'Tap the team that won.' : undefined;
  }

  function side(match: BracketMatchView, position: MatchPosition, key: SideKey) {
    const { sides, isBye, game } = match;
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
          <Text style={[shared.body, isMoving && styles.chosenText]}>
            {team.players.map(({ name }) => name).join(', ')}
          </Text>
        </View>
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
            <Text style={[shared.body, styles.chosenText]}>
              {champion.players.map(({ name }) => name).join(', ')}
            </Text>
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
              {!isReordering && (match.game || isPlayable(match)) && (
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

/** Whether both teams are known and haven't played yet. */
function isPlayable({ sides, game }: BracketMatchView): boolean {
  return sides.a !== undefined && sides.b !== undefined && !game;
}

/** The first round with a match left to play, or the final once all are played. */
function findCurrentRound(rounds: BracketMatchView[][]): number {
  const current = rounds.findIndex((matches) =>
    matches.some(({ isBye, game }) => !isBye && !game),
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
  action: { padding: 12, borderTopWidth: 1, borderColor: colors.border },
  chosen: { backgroundColor: colors.action },
  chosenText: { color: colors.actionText },
  champion: { padding: 12, borderRadius: 12, backgroundColor: colors.action },
});
