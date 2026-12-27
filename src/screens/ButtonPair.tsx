import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** Two buttons side by side, which leaves more of the screen for a list. */
export function ButtonPair({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <View style={styles.pair}>
      <View style={styles.half}>{left}</View>
      <View style={styles.half}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  half: { flex: 1 },
});
