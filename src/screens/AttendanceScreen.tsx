import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { type GroupSession, type GroupView, MIN_TEAMS } from '../session/groupSession';
import { AttendanceList } from './AttendanceList';
import { Button } from './Button';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import { TeamCount } from './TeamCount';
import { useAttendance } from './useAttendance';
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
  const attendance = useAttendance(session, group, lastTeams);
  const { present, adding } = attendance;
  const [teamCount, setTeamCount] = useState(lastTeams?.length ?? MIN_TEAMS);
  const making = useSaving();

  const canMake = !making.isSaving && !adding.isSaving && present.length >= teamCount;

  async function make() {
    const presentIds = present.map(({ id }) => id);
    if (await making.save(() => session.makeTeams(presentIds, teamCount))) onMade();
  }

  return (
    <View style={shared.screen}>
      <ScrollView style={shared.scroll} contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={shared.title}>
          Who showed up?
        </Text>
        <AttendanceList players={group.players} attendance={attendance} />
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
