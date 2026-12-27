import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, shared, targets } from './style';

type FoldoutProps = {
  label: string;
  /** What is chosen now, so that it can be checked without opening it. */
  value: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
};

/** One line for something that is usually right. Tapping it shows how to change it. */
export function Foldout({ label, value, isOpen, onToggle, children }: FoldoutProps) {
  return (
    <View style={styles.foldout}>
      <Pressable
        role="button"
        aria-expanded={isOpen}
        onPress={onToggle}
        style={styles.line}
      >
        <Text style={shared.heading}>{label}</Text>
        <Text style={[shared.body, styles.value]}>{value}</Text>
        <Text aria-hidden style={shared.heading}>
          {isOpen ? '−' : '+'}
        </Text>
      </Pressable>
      {isOpen && <View style={styles.contents}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  foldout: { borderBottomWidth: 1, borderColor: colors.line },
  line: {
    minHeight: targets.playing,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  value: { flex: 1, textAlign: 'right' },
  contents: { gap: 8, paddingBottom: 12 },
});
