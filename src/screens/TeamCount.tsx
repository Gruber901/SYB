import { StyleSheet, Text, View } from 'react-native';

import { MIN_TEAMS } from '../session/groupSession';
import { Button } from './Button';
import { shared } from './style';

type TeamCountProps = {
  teamCount: number;
  playerCount: number;
  /** Says the number of teams, and anything that helps in choosing it. */
  label: string;
  disabled?: boolean;
  onChange: (teamCount: number) => void;
};

/** Buttons for having fewer or more teams, as far as there are players for them. */
export function TeamCount(props: TeamCountProps) {
  const { teamCount, playerCount, label, disabled = false, onChange } = props;
  return (
    <View style={styles.row}>
      <View style={styles.step}>
        <Button
          label="−"
          accessibleLabel="Fewer teams"
          look="plain"
          disabled={disabled || teamCount <= MIN_TEAMS}
          onPress={() => onChange(teamCount - 1)}
        />
      </View>
      <Text role="status" style={[shared.heading, styles.label]}>
        {label}
      </Text>
      <View style={styles.step}>
        <Button
          label="+"
          accessibleLabel="More teams"
          look="plain"
          disabled={disabled || teamCount >= playerCount}
          onPress={() => onChange(teamCount + 1)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  step: { width: 64 },
  label: { flex: 1, textAlign: 'center' },
});
