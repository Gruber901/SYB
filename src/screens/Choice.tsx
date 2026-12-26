import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, shared } from './style';

type ChoiceProps = {
  label: string;
  /** Read aloud in place of a label that is too short to stand alone. */
  accessibleLabel?: string;
  isChosen: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** One of a few options side by side, filled in when it is chosen. */
export function Choice(props: ChoiceProps) {
  const { label, accessibleLabel, isChosen, disabled = false, onPress } = props;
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
        isChosen && styles.chosen,
        disabled && !isChosen && shared.buttonDisabled,
      ]}
    >
      <Text style={[shared.buttonText, styles.label, !isChosen && styles.text]}>{label}</Text>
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
  // Long labels wrap.
  label: { textAlign: 'center' },
  text: { color: colors.text },
});
