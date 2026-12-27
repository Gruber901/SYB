import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, shared, targets } from './style';

type ListRowProps = {
  name: string;
  note?: string;
  disabled?: boolean;
  onPress: () => void;
};

/** A tappable line in a list of players or groups. */
export function ListRow({ name, note, disabled, onPress }: ListRowProps) {
  return (
    <Pressable
      role="button"
      disabled={disabled}
      onPress={onPress}
      style={styles.row}
    >
      <Text style={[shared.body, styles.name]}>{name}</Text>
      <Text style={[shared.body, styles.note]}>{note}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: targets.playing,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  name: { flexShrink: 1, fontWeight: '700' },
  // Long notes, such as everyone on a team, wrap within the row.
  note: { flexShrink: 1, textAlign: 'right', color: colors.secondary },
});
