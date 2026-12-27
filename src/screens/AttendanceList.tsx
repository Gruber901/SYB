import { StyleSheet, Text, View } from 'react-native';

import type { PlayerView } from '../session/groupSession';
import { Button } from './Button';
import { Choice } from './Choice';
import { NameField } from './NameField';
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
      <View style={shared.grid}>
        {players.map((player) => {
          const isPresent = present.includes(player);
          const name = player.isYou ? `${player.name} (you)` : player.name;
          return (
            <Choice
              key={player.id}
              label={isPresent ? `✓ ${name}` : name}
              accessibleLabel={name}
              isChosen={isPresent}
              onPress={() => toggle(player.id)}
            />
          );
        })}
      </View>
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
