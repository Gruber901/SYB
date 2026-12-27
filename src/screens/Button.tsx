import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, shared, targets } from './style';

type ButtonProps = {
  label: string;
  /** Read aloud in place of a label that is only a symbol. */
  accessibleLabel?: string;
  onPress: () => void;
  disabled?: boolean;
  /** `main` for a screen's main action, `danger` for one that takes something away. */
  look?: 'main' | 'plain' | 'danger';
};

export function Button(props: ButtonProps) {
  const { label, accessibleLabel, onPress, disabled = false, look = 'main' } = props;
  return (
    <Pressable
      role="button"
      aria-label={accessibleLabel}
      disabled={disabled}
      onPress={onPress}
      style={[shared.button, looks[look], disabled && shared.buttonDisabled]}
    >
      <Text style={[shared.buttonText, look === 'plain' && styles.plainText]}>{label}</Text>
    </Pressable>
  );
}

const looks = StyleSheet.create({
  main: { minHeight: targets.main },
  plain: {
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  danger: { backgroundColor: colors.problem },
});

const styles = StyleSheet.create({ plainText: { color: colors.text } });
