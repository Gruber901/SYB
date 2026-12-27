import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  type CurrentTeamsView,
  type GroupSession,
  MIN_TEAMS,
  type Sides,
  type TeamView,
} from '../session/groupSession';
import { Button } from './Button';
import { ButtonPair } from './ButtonPair';
import { ListRow } from './ListRow';
import { SavingProblem } from './SavingProblem';
import { colors, shared, targets, teamColor } from './style';
import { TeamCount } from './TeamCount';
import { useSaving } from './useSaving';

type TeamsScreenProps = {
  session: GroupSession;
  currentTeams: CurrentTeamsView;
  /** Whether to say that a game was just saved, so that it isn't recorded twice. */
  isGameSaved: boolean;
  onChoosePlayers: () => void;
  onStartOver: () => void;
  /** Starts a game between two teams. */
  onPlay: (teams: Sides<TeamView>) => void;
  /** Asks which teams played, when there are more than two. */
  onPickTeams: () => void;
  onBack: () => void;
};

/** Shows the current teams. Tapping a player and then a team moves the player. */
export function TeamsScreen(props: TeamsScreenProps) {
  const {
    session,
    currentTeams,
    isGameSaved,
    onChoosePlayers,
    onStartOver,
    onPlay,
    onPickTeams,
    onBack,
  } = props;
  const { teams, playable, canReshuffle } = currentTeams;
  const [movingId, setMovingId] = useState<string>();
  const saving = useSaving();
  const everyone = teams.flatMap(({ players }) => players);
  // Missing if another phone has since taken the player off the teams.
  const moving = everyone.find(({ id }) => id === movingId);

  async function moveTo(teamNumber: number) {
    if (!moving) return;
    if (await saving.save(() => session.movePlayer(moving.id, teamNumber))) {
      setMovingId(undefined);
    }
  }

  function reshuffle(teamCount = teams.length) {
    setMovingId(undefined);
    saving.save(() => session.reshuffleTeams(teamCount));
  }

  function startGame() {
    if (playable.length > 2) onPickTeams();
    else onPlay({ a: playable[0], b: playable[1] });
  }

  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content}>
        <Text role="heading" style={shared.title}>
          Teams
        </Text>
        <Text role="status" style={shared.body}>
          {moving
            ? `Now tap a team to move ${moving.name} there.`
            : isGameSaved
              ? 'The game was saved. The teams are kept for another.'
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
                style={[styles.team, { backgroundColor: teamColor(number) }, canMoveHere && styles.target]}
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
      <TeamCount
        teamCount={teams.length}
        playerCount={everyone.length}
        label={`${teams.length} teams of ${describeSizes(teams)}`}
        disabled={saving.isSaving || everyone.length < MIN_TEAMS}
        // Players hidden since can leave fewer people than teams.
        onChange={(teamCount) => reshuffle(Math.min(teamCount, everyone.length))}
      />
      <ButtonPair
        left={<Button label="Who’s here" look="plain" onPress={onChoosePlayers} />}
        right={<Button label="Start over" look="plain" onPress={onStartOver} />}
      />
      <ButtonPair
        left={<Button label="Back" look="plain" onPress={onBack} />}
        right={
          <Button
            label={saving.isSaving ? 'Saving…' : 'Reshuffle'}
            look="plain"
            disabled={!canReshuffle || saving.isSaving}
            onPress={() => reshuffle()}
          />
        }
      />
      <Button
        label="New game"
        disabled={playable.length < 2 || saving.isSaving}
        onPress={startGame}
      />
    </View>
  );
}

/** Such as "5", or "5–6" when sizes differ. */
function describeSizes(teams: TeamView[]): string {
  const sizes = teams.map(({ players }) => players.length);
  const smallest = Math.min(...sizes);
  const largest = Math.max(...sizes);
  return smallest === largest ? `${smallest}` : `${smallest}–${largest}`;
}

function countPlayers(count: number): string {
  return count === 1 ? '1 player' : `${count} players`;
}

const styles = StyleSheet.create({
  team: {
    minHeight: targets.playing,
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
