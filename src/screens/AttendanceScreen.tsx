import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { type GroupSession, type GroupView, MIN_TEAMS } from '../session/groupSession';
import { Button } from './Button';
import { ListRow } from './ListRow';
import { NameField } from './NameField';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { TeamCount } from './TeamCount';
import { useAddPlayer } from './useAddPlayer';
import { useSaving } from './useSaving';

type AttendanceScreenProps = {
  session: GroupSession;
  group: GroupView;
  /** Whether to begin with nobody chosen, rather than everyone on the current teams. */
  startsOver: boolean;
  onMade: () => void;
  onBack: () => void;
};

/** Where an organizer taps who showed up and chooses how many teams to make. */
export function AttendanceScreen(props: AttendanceScreenProps) {
  const { session, group, startsOver, onMade, onBack } = props;
  const lastTeams = startsOver ? undefined : group.currentTeams?.teams;
  // Starts from the last teams, since mostly the same people are still there.
  const [chosenIds, setChosenIds] = useState<ReadonlySet<string>>(
    () => new Set(lastTeams?.flatMap(({ players }) => players.map(({ id }) => id))),
  );
  const [teamCount, setTeamCount] = useState(lastTeams?.length ?? MIN_TEAMS);
  const {
    name: newName,
    setName: setNewName,
    saving: adding,
    canAdd,
    add,
  } = useAddPlayer(session);
  const making = useSaving();

  // Someone chosen here may since have been hidden or deleted on another phone.
  const present = group.players.filter(({ id }) => chosenIds.has(id));
  const canMake = !making.isSaving && !adding.isSaving && present.length >= teamCount;

  function toggle(playerId: string) {
    setChosenIds((ids) => {
      const next = new Set(ids);
      if (!next.delete(playerId)) next.add(playerId);
      return next;
    });
  }

  async function addAndChoose() {
    const added = await add();
    if (added) setChosenIds((ids) => new Set(ids).add(added.id));
  }

  async function make() {
    const presentIds = present.map(({ id }) => id);
    if (await making.save(() => session.makeTeams(presentIds, teamCount))) onMade();
  }

  return (
    <View style={shared.screen}>
      <ScrollView contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={shared.title}>
          Who showed up?
        </Text>
        <View>
          {group.players.map(({ id, name, isYou }) => (
            <ListRow
              key={id}
              name={name}
              note={isYou ? 'You' : undefined}
              isChosen={chosenIds.has(id)}
              onPress={() => toggle(id)}
            />
          ))}
        </View>
        <NameField
          label="Someone new"
          value={newName}
          onChangeText={setNewName}
          editable={!adding.isSaving}
          autoComplete="off"
          onSubmitEditing={addAndChoose}
        />
        <Button
          label={adding.isSaving ? 'Adding…' : 'Add player'}
          look="plain"
          disabled={!canAdd}
          onPress={addAndChoose}
        />
        <SavingProblem saving={adding} failure="The player wasn’t added." />
      </ScrollView>
      <TeamCount
        teamCount={teamCount}
        playerCount={present.length}
        label={`${teamCount} teams, ${present.length} here`}
        onChange={setTeamCount}
      />
      <SavingProblem saving={making} failure="The teams weren’t made." />
      <Button label="Back" look="plain" onPress={onBack} />
      <Button
        label={making.isSaving ? 'Making teams…' : 'Make teams'}
        disabled={!canMake}
        onPress={make}
      />
    </View>
  );
}
