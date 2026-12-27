import { StyleSheet, Text, View } from 'react-native';

import type { PlayerView } from '../session/groupSession';
import { Button } from './Button';
import { NameField } from './NameField';
import { PlayerChoices } from './PlayerChoices';
import { SavingProblem } from './SavingProblem';
import { shared } from './style';
import type { Attendance } from './useAttendance';

type AttendanceListProps = {
  /** Everyone who can be chosen. */
  players: PlayerView[];
  attendance: Attendance;
};

/** The players to tap as present, and a field to add someone new. */
export function AttendanceList({ players, attendance }: AttendanceListProps) {
  const { present, toggle, clear, newName, setNewName, adding, canAdd, addNew } = attendance;
  return (
    <>
      <View style={styles.count}>
        <Text role="status" style={shared.heading}>
          {present.length} here
        </Text>
        <Button
          label="Clear all"
          look="plain"
          disabled={present.length === 0}
          onPress={clear}
        />
      </View>
      <PlayerChoices
        players={players}
        isChosen={(player) => present.includes(player)}
        onPress={toggle}
      />
      <NameField
        label="Someone new"
        value={newName}
        onChangeText={setNewName}
        editable={!adding.isSaving}
        autoComplete="off"
        onSubmitEditing={addNew}
      />
      <Button
        label={adding.isSaving ? 'Adding…' : 'Add player'}
        look="plain"
        disabled={!canAdd}
        onPress={addNew}
      />
      <SavingProblem saving={adding} failure="The player wasn’t added." />
    </>
  );
}

const styles = StyleSheet.create({
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
