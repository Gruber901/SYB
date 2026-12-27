import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, shared, targets } from './style';

type ListRowProps = {
  name: string;
  note?: string;
  /** Given for a row that is chosen by tapping, rather than one that opens something. */
  isChosen?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** A tappable line in a list of players or groups. */
export function ListRow({ name, note, isChosen, disabled, onPress }: ListRowProps) {
  const isChoice = isChosen !== undefined;
  const textColor = isChosen && styles.chosenText;
  return (
    <Pressable
      role={isChoice ? 'checkbox' : 'button'}
      aria-checked={isChosen}
      disabled={disabled}
      onPress={onPress}
      style={[styles.row, isChoice && styles.choice, isChosen && styles.chosen]}
    >
      <Text style={[shared.body, styles.name, textColor]}>
        {isChosen && '✓ '}
        {name}
      </Text>
      <Text style={[shared.body, styles.note, textColor]}>{note}</Text>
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
  choice: { paddingHorizontal: 12 },
  chosen: { backgroundColor: colors.action },
  chosenText: { color: colors.actionText },
  name: { flexShrink: 1, fontWeight: '700' },
  // Long notes, such as everyone on a team, wrap within the row.
  note: { flexShrink: 1, textAlign: 'right', color: colors.secondary },
});
