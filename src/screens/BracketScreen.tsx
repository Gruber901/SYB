import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type {
  BracketMatchView,
  BracketTeamView,
  BracketView,
  GroupSession,
  SideKey,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { SavingProblem } from './SavingProblem';
import { Stepper } from './Stepper';
import { colors, shared } from './style';
import { useSaving } from './useSaving';

type BracketScreenProps = {
  session: GroupSession;
  bracket: BracketView;
  onBack: () => void;
};

/** Shows a bracket one round at a time. Tapping two teams in the first round swaps them. */
export function BracketScreen({ session, bracket, onBack }: BracketScreenProps) {
  const { rounds, teams } = bracket;
  const [roundIndex, setRoundIndex] = useState(0);
  const [movingId, setMovingId] = useState<string>();
  const saving = useSaving();
  const moving = teams.find(({ id }) => id === movingId);
  const isFirstRound = roundIndex === 0;

  function showRound(index: number) {
    setMovingId(undefined);
    setRoundIndex(index);
  }

  async function tap(team: BracketTeamView) {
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

  const describeTeam = ({ name, players }: BracketTeamView, isChosen = false) => (
    <>
      <Text style={[shared.heading, isChosen && styles.chosenText]}>
        {isChosen && '✓ '}
        {name}
      </Text>
      <Text style={[shared.body, isChosen && styles.chosenText]}>
        {players.map((player) => player.name).join(', ')}
      </Text>
    </>
  );

  function side({ sides, isBye }: BracketMatchView, matchIndex: number, key: SideKey) {
    const team = sides[key];
    if (!team) {
      const earlierIndex = matchIndex * 2 + (key === 'a' ? 0 : 1);
      const earlier = nameMatch(roundIndex - 1, rounds.length, earlierIndex);
      return (
        <View style={styles.side}>
          <Text style={shared.body}>
            {isBye ? 'Bye: goes straight to the next round' : `Winner of ${earlier}`}
          </Text>
        </View>
      );
    }
    if (!isFirstRound) return <View style={styles.side}>{describeTeam(team)}</View>;
    const isChosen = team.id === moving?.id;
    return (
      <Pressable
        role="button"
        aria-pressed={isChosen}
        disabled={saving.isSaving}
        onPress={() => tap(team)}
        style={[styles.side, isChosen && styles.chosen]}
      >
        {describeTeam(team, isChosen)}
      </Pressable>
    );
  }

  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          {bracket.name}
        </Text>
        {isFirstRound && (
          <Text role="status" style={shared.body}>
            {moving
              ? `Now tap the team to swap with ${moving.name}.`
              : 'To swap two teams, tap one and then the other.'}
          </Text>
        )}
        {rounds[roundIndex].map((match, index) => (
          <View key={index} style={styles.match}>
            <Text style={[shared.body, styles.matchName]}>
              {nameMatch(roundIndex, rounds.length, index)}
            </Text>
            {side(match, index, 'a')}
            <View style={styles.divider} />
            {side(match, index, 'b')}
          </View>
        ))}
      </ScrollView>
      <SavingProblem saving={saving} failure="The order wasn’t changed." />
      <Stepper
        label={nameRound(roundIndex, rounds.length)}
        back={{
          symbol: '‹',
          accessibleLabel: 'Previous round',
          disabled: isFirstRound,
          onPress: () => showRound(roundIndex - 1),
        }}
        next={{
          symbol: '›',
          accessibleLabel: 'Next round',
          disabled: roundIndex === rounds.length - 1,
          onPress: () => showRound(roundIndex + 1),
        }}
      />
      <ButtonPair
        left={<Button label="Back" look="plain" onPress={onBack} />}
        right={
          <Button
            label={saving.isSaving ? 'Saving…' : 'Redraw'}
            look="plain"
            disabled={saving.isSaving}
            onPress={redraw}
          />
        }
      />
    </View>
  );
}

/** Such as "Semifinals". */
function nameRound(index: number, roundCount: number): string {
  const name = nameLastRound(index, roundCount);
  if (!name) return `Round ${index + 1}`;
  return name === 'Final' ? name : `${name}s`;
}

/** Such as "Semifinal 2", or "Round 1, match 3". */
function nameMatch(roundIndex: number, roundCount: number, matchIndex: number): string {
  const name = nameLastRound(roundIndex, roundCount);
  if (!name) return `Round ${roundIndex + 1}, match ${matchIndex + 1}`;
  return name === 'Final' ? name : `${name} ${matchIndex + 1}`;
}

/** The last three rounds have names of their own. */
function nameLastRound(index: number, roundCount: number): string | undefined {
  return ['Final', 'Semifinal', 'Quarterfinal'][roundCount - 1 - index];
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
  side: { minHeight: 64, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center' },
  divider: { height: 1, backgroundColor: colors.border },
  chosen: { backgroundColor: colors.action },
  chosenText: { color: colors.actionText },
});
