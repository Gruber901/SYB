import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CurrentTeamsView, GroupSession } from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { ListRow } from './ListRow';
import { SavingProblem } from './SavingProblem';
import { colors, shared } from './style';
import { useSaving } from './useSaving';

type TeamsScreenProps = {
  session: GroupSession;
  currentTeams: CurrentTeamsView;
  onChoosePlayers: () => void;
  onBack: () => void;
};

/** Shows the current teams. Tapping a player and then a team moves the player. */
export function TeamsScreen(props: TeamsScreenProps) {
  const { session, currentTeams, onChoosePlayers, onBack } = props;
  const { teams, canReshuffle } = currentTeams;
  const [movingId, setMovingId] = useState<string>();
  const saving = useSaving();
  // Missing if another phone has since taken the player off the teams.
  const moving = teams.flatMap(({ players }) => players).find(({ id }) => id === movingId);

  async function moveTo(teamNumber: number) {
    if (!moving) return;
    if (await saving.save(() => session.movePlayer(moving.id, teamNumber))) {
      setMovingId(undefined);
    }
  }

  function reshuffle() {
    setMovingId(undefined);
    saving.save(() => session.reshuffleTeams());
  }

  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          Teams
        </Text>
        <Text role="status" style={shared.body}>
          {moving
            ? `Now tap a team to move ${moving.name} there.`
            : 'To move someone, tap their name and then a team.'}
        </Text>
        {teams.map(({ number, players }) => {
          const canMoveHere =
            moving !== undefined && !players.includes(moving) && !saving.isSaving;
          return (
            <View key={number}>
              <Pressable
                role="button"
                disabled={!canMoveHere}
                onPress={() => moveTo(number)}
                style={[styles.team, canMoveHere && styles.target]}
              >
                <Text style={shared.heading}>Team {number}</Text>
                <Text style={shared.body}>
                  {canMoveHere ? 'Move here' : countPlayers(players.length)}
                </Text>
              </Pressable>
              {players.map(({ id, name, isYou }) => (
                <ListRow
                  key={id}
                  name={name}
                  note={isYou ? 'You' : undefined}
                  isChosen={id === moving?.id}
                  disabled={saving.isSaving}
                  onPress={() => setMovingId(id === moving?.id ? undefined : id)}
                />
              ))}
            </View>
          );
        })}
      </ScrollView>
      <SavingProblem saving={saving} failure="The teams weren’t changed." />
      <ButtonPair
        left={<Button label="Back" look="plain" onPress={onBack} />}
        right={<Button label="Who’s here" look="plain" onPress={onChoosePlayers} />}
      />
      <Button
        label={saving.isSaving ? 'Saving…' : 'Reshuffle'}
        disabled={!canReshuffle || saving.isSaving}
        onPress={reshuffle}
      />
    </View>
  );
}

function countPlayers(count: number): string {
  return count === 1 ? '1 player' : `${count} players`;
}

const styles = StyleSheet.create({
  team: {
    minHeight: 60,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
  },
  // The thicker border takes its room from the padding, so the text stays put.
  target: { borderColor: colors.action, borderWidth: 4, paddingHorizontal: 10 },
});
