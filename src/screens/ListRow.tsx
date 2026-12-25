import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, shared } from './style';

type ListRowProps = { name: string; note?: string; onPress: () => void };

/** A tappable line in a list of players or groups. */
export function ListRow({ name, note, onPress }: ListRowProps) {
  return (
    <Pressable role="button" onPress={onPress} style={styles.row}>
      <Text style={[shared.body, styles.name]}>{name}</Text>
      <Text style={shared.body}>{note}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  name: { flexShrink: 1, fontWeight: '700' },
});
