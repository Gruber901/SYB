import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, shared } from './style';

type ChoiceProps = {
  label: string;
  /** Read aloud in place of a label that is too short to stand alone. */
  accessibleLabel?: string;
  isChosen: boolean;
  /** For names that have to fit beside each other. Leaves out the mark of a chosen one. */
  isCompact?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** One of a few options side by side, filled in when it is chosen. */
export function Choice(props: ChoiceProps) {
  const { label, accessibleLabel, isChosen, isCompact, disabled = false, onPress } = props;
  return (
    <Pressable
      role="button"
      aria-label={accessibleLabel}
      aria-pressed={isChosen}
      disabled={disabled}
      onPress={onPress}
      style={[
        shared.button,
        styles.choice,
        isCompact && styles.compact,
        isChosen && styles.chosen,
        disabled && !isChosen && shared.buttonDisabled,
      ]}
    >
      <Text
        style={[
          shared.buttonText,
          isCompact && styles.compactText,
          !isChosen && styles.text,
        ]}
      >
        {isChosen && !isCompact && (
          <Text aria-hidden style={styles.markSpot}>
            <Text style={styles.mark}>✓</Text>
          </Text>
        )}
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: {
    paddingHorizontal: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chosen: { borderColor: colors.action, backgroundColor: colors.action },
  compact: { paddingHorizontal: 6 },
  compactText: { fontSize: 15 },
  text: { color: colors.text },
  // Hangs from an empty spot before the first word, so that it is beside it on any line
  // and nothing moves when it is tapped.
  markSpot: { position: 'relative' },
  mark: { position: 'absolute', right: 0, bottom: 0, fontSize: 14 },
});
