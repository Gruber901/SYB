import { View } from 'react-native';

import type { PlayerView } from '../session/groupSession';
import { Button } from './Button';
import { ListRow } from './ListRow';
import { NameField } from './NameField';
import { SavingProblem } from './SavingProblem';
import type { Attendance } from './useAttendance';

type AttendanceListProps = {
  /** Everyone who can be chosen. */
  players: PlayerView[];
  attendance: Attendance;
};

/** The players to tap as present, and a field to add someone new. */
export function AttendanceList({ players, attendance }: AttendanceListProps) {
  const { present, toggle, newName, setNewName, adding, canAdd, addNew } = attendance;
  return (
    <>
      <View>
        {players.map((player) => (
          <ListRow
            key={player.id}
            name={player.name}
            note={player.isYou ? 'You' : undefined}
            isChosen={present.includes(player)}
            onPress={() => toggle(player.id)}
          />
        ))}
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
